import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useUsers } from '../hooks/useUsers';
import { formatDateDMY } from '../services/customerEquipmentHistory';
import { formatFileSize, kindLabel, performerName, workStatusLabel, type LogEntry } from '../services/customerInstrumentLog';
import {
  deleteInstrumentLog,
  deleteLogAttachment,
  subscribeToInstrumentLog,
} from '../services/customerInstrumentLogService';
import { InstrumentLogForm, type LogFormMessage } from '../components/customers/InstrumentLogForm';

/** A time (ISO string) as DD/MM/YYYY in local time. */
function formatUploadedAt(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return formatDateDMY(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
}

/**
 * One work entry of a customer instrument on its own page (Phase 68D, R21):
 * description, Performed by, files, Entered by, Edit and Previous versions.
 * An Admin can also delete a single file or the whole entry (R22/R23).
 */
export const InstrumentLogEntryPage: React.FC = () => {
  const { customerCode = '', serialKey = '', logId = '' } = useParams<{
    customerCode: string;
    serialKey: string;
    logId: string;
  }>();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { users } = useUsers();

  // undefined = still loading, null = does not exist
  const [entry, setEntry] = useState<LogEntry | null | undefined>(undefined);
  const [editing, setEditing] = useState(false);
  const [showRevisions, setShowRevisions] = useState(false);
  const [message, setMessage] = useState<LogFormMessage | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setEntry(undefined);
    return subscribeToInstrumentLog(logId, setEntry, () => {
      setEntry(null);
    });
  }, [logId]);

  const instrumentLink = `/customers/${encodeURIComponent(customerCode)}/instruments/${encodeURIComponent(serialKey)}`;
  const backLink = (
    <Link to={instrumentLink} className="text-sm text-primary-600 hover:underline">
      ← Back to instrument
    </Link>
  );

  if (entry === undefined) {
    return (
      <div className="flex-1 flex justify-center items-center h-64">
        <div className="text-gray-500">Loading work entry...</div>
      </div>
    );
  }

  if (entry === null) {
    return (
      <div className="flex-1 overflow-auto">
        <div className="max-w-3xl mx-auto px-4 py-16 text-center">
          <p className="text-gray-700 mb-4">This work entry no longer exists.</p>
          <Link to={instrumentLink} className="btn btn-primary">
            ← Back to instrument
          </Link>
        </div>
      </div>
    );
  }

  const userName = (uid: string): string => {
    const u = users.find((x) => x.uid === uid);
    if (!u) return uid || '—';
    return u.displayName?.trim() || performerName(u) || uid;
  };

  const handleDeleteFile = async (path: string, name: string) => {
    if (!window.confirm(`Delete ${name || 'this file'} permanently?`)) return;
    setDeleting(true);
    setMessage(null);
    try {
      await deleteLogAttachment(entry.id, path);
      setMessage({ kind: 'ok', text: 'File deleted.' });
    } catch (err) {
      console.error('Error deleting work entry file:', err);
      setMessage({ kind: 'error', text: 'Could not delete the file. Please try again.' });
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteEntry = async () => {
    if (
      !window.confirm(
        'Delete this work entry permanently? Its files and previous versions will also be deleted. This cannot be undone.'
      )
    )
      return;
    setDeleting(true);
    setMessage(null);
    try {
      await deleteInstrumentLog(entry.id);
      navigate(instrumentLink);
    } catch (err) {
      console.error('Error deleting work entry:', err);
      setMessage({
        kind: 'error',
        text: err instanceof Error && err.message ? err.message : 'Could not delete the work entry. Please try again.',
      });
      setDeleting(false);
    }
  };

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {backLink}

        {editing ? (
          <div className="mt-3">
            <InstrumentLogForm
              entry={entry}
              instrument={null}
              performedBy={entry.performedBy}
              onCancel={() => setEditing(false)}
              onDone={({ message: done }) => {
                setEditing(false);
                setMessage(done);
              }}
            />
          </div>
        ) : (
          <div className="card p-6 mt-3">
            <div className="flex flex-col sm:flex-row justify-between gap-4">
              <div>
                <div className="text-sm text-gray-500">{formatDateDMY(entry.date)}</div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {kindLabel(entry)}
                  {entry.revisions.length > 0 && (
                    <span className="ml-2 align-middle inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                      Edited
                    </span>
                  )}
                </h1>
              </div>
              <div className="flex flex-wrap items-start gap-2">
                <button type="button" className="btn btn-secondary" disabled={deleting} onClick={() => setEditing(true)}>
                  Edit
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    className="btn btn-secondary text-red-600"
                    disabled={deleting}
                    onClick={() => void handleDeleteEntry()}
                  >
                    Delete entry
                  </button>
                )}
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-sm">
              <div className="flex gap-2">
                <dt className="text-gray-500 w-32 shrink-0">Reference No.</dt>
                <dd className="text-gray-900">{entry.referenceNo || '—'}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-gray-500 w-32 shrink-0">Work status</dt>
                <dd className="text-gray-900">{workStatusLabel(entry.workStatus)}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-gray-500 w-32 shrink-0">Performed by</dt>
                <dd className="text-gray-900">{entry.performedBy || '—'}</dd>
              </div>
            </dl>

            <div className="mt-4 whitespace-pre-wrap text-sm text-gray-900">{entry.description || '—'}</div>

            <div className="mt-4 text-sm text-gray-700">
              <div className="text-gray-600">Files:</div>
              {entry.attachments.length === 0 ? (
                <div className="text-gray-400">No files</div>
              ) : (
                <ul className="mt-1 space-y-1">
                  {entry.attachments.map((a) => (
                    <li key={a.path || a.url}>
                      <a href={a.url} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">
                        {a.name || 'File'}
                      </a>{' '}
                      <span className="text-gray-500">({formatFileSize(a.size)})</span>
                      {isAdmin && (
                        <button
                          type="button"
                          className="ml-3 text-red-600 hover:underline"
                          disabled={deleting}
                          onClick={() => void handleDeleteFile(a.path, a.name)}
                        >
                          Delete file
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-4 text-xs text-gray-500">
              Entered by {userName(entry.createdBy)}
              {entry.createdAt && ` on ${formatUploadedAt(entry.createdAt.toISOString())}`}
            </div>

            {entry.revisions.length > 0 && (
              <div className="mt-4">
                <button
                  type="button"
                  className="text-sm text-primary-600 hover:underline"
                  onClick={() => setShowRevisions((v) => !v)}
                >
                  Previous versions ({entry.revisions.length})
                </button>
                {showRevisions && (
                  <ol className="mt-3 space-y-3 text-sm text-gray-700">
                    {[...entry.revisions].reverse().map((rev, i) => (
                      <li key={`${rev.savedAt}-${i}`} className="border-l-2 border-gray-300 pl-3">
                        <div className="text-xs text-gray-500">
                          Saved by {userName(rev.savedBy)} on {formatUploadedAt(rev.savedAt)}
                        </div>
                        <div>
                          {formatDateDMY(rev.date)} · {kindLabel(rev)} · Ref. No. {rev.referenceNo || '—'} ·{' '}
                          {workStatusLabel(rev.workStatus)}
                        </div>
                        <div>Performed by: {rev.performedBy || '—'}</div>
                        <div className="whitespace-pre-wrap">{rev.description || '—'}</div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </div>
        )}

        {message && (
          <p className={`mt-3 text-sm ${message.kind === 'error' ? 'text-red-600' : 'text-green-700'}`}>{message.text}</p>
        )}
      </div>
    </div>
  );
};
