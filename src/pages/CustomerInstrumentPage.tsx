import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { Customer } from '../types';
import { customerService } from '../services/customerService';
import { useJobs } from '../hooks/useJobs';
import { buildEquipmentRows, formatDateDMY } from '../services/customerEquipmentHistory';
import {
  INSTRUMENT_FIELDS,
  buildInstrumentList,
  dossierKeyOf,
  missingRequiredFields,
  type CustomerInstrument,
  type InstrumentFields,
} from '../services/customerInstrumentList';
import {
  addInstrumentPhoto,
  changeInstrumentSerial,
  deleteInstrumentPhoto,
  deleteUnusedInstrument,
  findInstrumentByDossierKey,
  saveCustomerInstrument,
  subscribeToCustomerInstruments,
} from '../services/customerInstrumentService';
import {
  PHOTO_KINDS,
  currentPhoto,
  isAcceptedImage,
  shrinkImage,
  type PhotoKind,
} from '../services/customerInstrumentPhotos';
import { kindLabel, mergeHistory, workStatusLabel, type LogEntry } from '../services/customerInstrumentLog';
import { subscribeToInstrumentLogs } from '../services/customerInstrumentLogService';
import { takeFlash } from '../utils/flashMessage';
import { EquipmentStatusBadge } from '../components/customers/EquipmentStatusBadge';
import { SuggestInput } from '../components/customers/SuggestInput';
import { locationChoices, suggestionsFor } from '../utils/instrumentFieldSuggest';
import { useInstrumentPopupNames } from '../hooks/useInstrumentPopupNames';

const TH = 'px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider';
const TD = 'px-4 py-3 text-sm text-gray-600 whitespace-nowrap';

/** A photo's ISO upload time as DD/MM/YYYY in local time. */
function formatUploadedAt(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return formatDateDMY(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
}

/**
 * One instrument of a customer (Phase 68): its stored data (editable by any
 * signed-in user, like "Edit customer"), the latest calibration per type and
 * the full calibration history from job items.
 */
export const CustomerInstrumentPage: React.FC = () => {
  const { customerCode = '', serialKey = '' } = useParams<{ customerCode: string; serialKey: string }>();
  const { jobs, loading: jobsLoading } = useJobs();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [customerLoading, setCustomerLoading] = useState(true);
  const [instruments, setInstruments] = useState<CustomerInstrument[]>([]);
  const [instrumentsLoading, setInstrumentsLoading] = useState(true);

  const [form, setForm] = useState<InstrumentFields | null>(null); // null = not editing
  const [saving, setSaving] = useState(false);
  // Inline feedback: a toast from this page would not show (see CustomerDetailPage).
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  // Photos (Phase 68A): one hidden file input per kind; the live subscription shows a new photo.
  const photoInputs = useRef<Partial<Record<PhotoKind, HTMLInputElement | null>>>({});
  const [uploadingKind, setUploadingKind] = useState<PhotoKind | null>(null);
  const [deletingKind, setDeletingKind] = useState<PhotoKind | null>(null);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);

  // Work entries (Phase 68B): manual History rows with files. Each entry opens on its own
  // page (Phase 68D, R21); adding and editing happen on the work note page (Phase 77).
  const { isAdmin, currentUser } = useAuth();
  // App fix 13: Admin changes the Serial No. / deletes an instrument never used on a job.
  const [adminWorking, setAdminWorking] = useState(false);
  const navigate = useNavigate();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [logMessage, setLogMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const instrumentPath = `/customers/${encodeURIComponent(customerCode)}/instruments/${encodeURIComponent(serialKey)}`;

  // The message the work note page left after a save ("Work entry saved.").
  useEffect(() => {
    const flash = takeFlash(instrumentPath);
    if (flash) setLogMessage(flash);
  }, [instrumentPath]);

  useEffect(() => {
    let cancelled = false;
    setCustomerLoading(true);
    customerService
      .getCustomerByCode(customerCode)
      .then((c) => !cancelled && setCustomer(c))
      .catch(() => !cancelled && setCustomer(null))
      .finally(() => !cancelled && setCustomerLoading(false));
    return () => {
      cancelled = true;
    };
  }, [customerCode]);

  useEffect(() => {
    setInstrumentsLoading(true);
    return subscribeToCustomerInstruments(
      customerCode,
      (list) => {
        setInstruments(list);
        setInstrumentsLoading(false);
      },
      () => setInstrumentsLoading(false)
    );
  }, [customerCode]);

  // This customer's whole instrument list (Phase 68G keeps it for the Location pop-up, R40).
  const customerItems = useMemo(() => {
    const rows = buildEquipmentRows(jobs, new Date(), { completedOnly: true });
    return buildInstrumentList(customerCode, rows, instruments).items;
  }, [jobs, instruments, customerCode]);
  const item = useMemo(
    () => customerItems.find((i) => i.serialKey === serialKey) ?? null,
    [customerItems, serialKey]
  );
  // Phase 68G — Edit form pop-ups (R32): lists load when Edit is first opened.
  const popupNames = useInstrumentPopupNames(form !== null);
  const locations = useMemo(() => locationChoices(customerItems), [customerItems]);

  // Entries exist only for a saved instrument (ruling R17).
  const instrumentId = item?.instrument?.id ?? null;
  useEffect(() => {
    setLogs([]);
    if (!instrumentId) return;
    return subscribeToInstrumentLogs(instrumentId, setLogs, () =>
      setLogMessage({ kind: 'error', text: 'Could not load the work entries. Please reload the page.' })
    );
  }, [instrumentId]);

  const customerLink = `/customers/${encodeURIComponent(customerCode)}`;
  const backLink = (
    <Link to={customerLink} className="text-sm text-primary-600 hover:underline">
      ← {customer?.name || customerCode}
    </Link>
  );

  if (customerLoading || jobsLoading || instrumentsLoading) {
    return (
      <div className="flex-1 flex justify-center items-center h-64">
        <div className="text-gray-500">Loading instrument...</div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="flex-1 overflow-auto">
        <div className="max-w-3xl mx-auto px-4 py-16 text-center">
          <p className="text-gray-700 mb-4">Instrument not found</p>
          <Link to={customerLink} className="btn btn-primary">
            ← {customer?.name || customerCode}
          </Link>
        </div>
      </div>
    );
  }

  const handleSave = async () => {
    if (!form) return;
    const missing = missingRequiredFields(form);
    if (missing.length > 0) {
      setMessage({ kind: 'error', text: `Please fill in: ${missing.join(', ')}.` });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const existingId = item.instrument?.id ?? null;
      const clash = await findInstrumentByDossierKey(dossierKeyOf(form.dossierNo), existingId);
      if (clash) {
        setMessage({
          kind: 'error',
          text: `Dossier No. "${form.dossierNo.trim()}" is already used by serial ${clash.serialNumber} of customer ${clash.customerCode}.`,
        });
        return;
      }
      // Serial No. is read-only: always the one this page was opened for.
      await saveCustomerInstrument({ ...form, serialNumber: item.display.serialNumber, customerCode }, existingId);
      setForm(null);
      setMessage({ kind: 'ok', text: 'Instrument saved.' });
    } catch (err) {
      console.error('Error saving instrument:', err);
      setMessage({ kind: 'error', text: 'Could not save the instrument. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoChosen = async (kind: PhotoKind, file: File) => {
    const instrumentId = item.instrument?.id;
    if (!instrumentId) return;
    if (!isAcceptedImage(file.type)) {
      setPhotoMessage('Please choose a photo (JPG or PNG).');
      return;
    }
    setPhotoMessage(null);
    setUploadingKind(kind);
    try {
      let blob: Blob;
      try {
        blob = await shrinkImage(file);
      } catch (err) {
        console.error('Error reading photo:', err);
        setPhotoMessage('This photo could not be read. Please use a JPG or PNG photo.');
        return;
      }
      await addInstrumentPhoto(instrumentId, kind, blob);
    } catch (err) {
      console.error('Error uploading photo:', err);
      setPhotoMessage('Could not upload the photo. Please try again.');
    } finally {
      setUploadingKind(null);
    }
  };

  // Admin only (R24): permanently deletes the shown photo of one kind, after confirmation.
  const handlePhotoDelete = async (kind: PhotoKind, label: string) => {
    const instrumentId = item.instrument?.id;
    if (!instrumentId) return;
    const word = kind === 'instrument' ? 'Instrument' : 'Nameplate';
    if (!window.confirm(`Delete the shown ${word} photo permanently?`)) return;
    setPhotoMessage(null);
    setDeletingKind(kind);
    try {
      await deleteInstrumentPhoto(instrumentId, kind);
    } catch (err) {
      console.error(`Error deleting ${label}:`, err);
      setPhotoMessage(
        err instanceof Error && err.message ? err.message : 'Could not delete the photo. Please try again.'
      );
    } finally {
      setDeletingKind(null);
    }
  };

  const historyItems = mergeHistory(item.historyRows, logs);

  const adminName = () =>
    currentUser?.displayName || `${currentUser?.firstName || ''} ${currentUser?.lastName || ''}`.trim() || currentUser?.email || '';

  // App fix 13 (owner, 2026-12-16): Admin only; logged with who, old value and new value.
  const handleChangeSerial = async () => {
    const instrumentId = item.instrument?.id;
    if (!instrumentId || !currentUser) return;
    const typed = window.prompt(
      `Change the Serial No. of this instrument.\nCurrent: ${item.display.serialNumber}\n\n` +
        'Certificates already issued keep the serial they were issued with. The change is logged (who, old value, new value).\n\nNew Serial No.:',
      item.display.serialNumber,
    );
    if (typed === null) return;
    setAdminWorking(true);
    setMessage(null);
    try {
      const { serialKey: newKey } = await changeInstrumentSerial(instrumentId, typed, { uid: currentUser.uid, name: adminName() });
      navigate(`/customers/${encodeURIComponent(customerCode)}/instruments/${encodeURIComponent(newKey)}`, { replace: true });
      setMessage({ kind: 'ok', text: `Serial No. changed to ${typed.trim()}.` });
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error ? err.message : 'Could not change the Serial No.' });
    } finally {
      setAdminWorking(false);
    }
  };

  // App fix 13 (owner, 2026-12-16): Admin only; refused when the instrument is on a job or has work entries.
  const handleDeleteInstrument = async () => {
    const instrumentId = item.instrument?.id;
    if (!instrumentId) return;
    if (!window.confirm(`Delete instrument ${item.display.serialNumber} from the register permanently? This cannot be undone.`)) return;
    setAdminWorking(true);
    setMessage(null);
    try {
      await deleteUnusedInstrument(instrumentId);
      navigate(customerLink);
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error ? err.message : 'Could not delete the instrument.' });
    } finally {
      setAdminWorking(false);
    }
  };

  const latestRows = [...item.latestRows].sort((a, b) => a.equipmentName.localeCompare(b.equipmentName));

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {backLink}

        <div className="card p-6 mt-3 mb-6">
          <div className="flex flex-col sm:flex-row justify-between gap-4">
            <div>
              <div className="text-sm text-gray-500">Serial No. {item.display.serialNumber}</div>
              <h1 className="text-2xl font-bold text-gray-900">{item.display.name || '—'}</h1>
              {(item.instrument?.serialChanges ?? []).length > 0 && (
                <ul className="mt-1 text-xs text-gray-500" data-testid="serial-changes">
                  {(item.instrument?.serialChanges ?? []).map((c, i) => (
                    <li key={`${c.at}-${i}`}>
                      Serial No. changed from {c.oldSerial} to {c.newSerial} by {c.byName || c.byUid} on {new Date(c.at).toLocaleString()}
                    </li>
                  ))}
                </ul>
              )}
              {item.missing.length > 0 && (
                <div className="mt-2">
                  <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                    Incomplete
                  </span>
                  <span className="ml-2 text-sm text-gray-600">Missing: {item.missing.join(', ')}</span>
                </div>
              )}
            </div>
            {!form && (
              <div>
                <button
                  type="button"
                  className="btn btn-secondary whitespace-nowrap"
                  onClick={() => {
                    setForm({ ...item.display });
                    setMessage(null);
                  }}
                >
                  Edit
                </button>
                {isAdmin && item.instrument && (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary whitespace-nowrap ml-2"
                      disabled={adminWorking}
                      onClick={() => void handleChangeSerial()}
                    >
                      Change Serial No.
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary whitespace-nowrap ml-2 text-red-600"
                      disabled={adminWorking}
                      onClick={() => void handleDeleteInstrument()}
                    >
                      Delete instrument
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {form ? (
            <div className="mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {INSTRUMENT_FIELDS.map((f) => (
                  <label key={f.key} className="block">
                    <span className="block text-sm font-medium text-gray-700">
                      {f.label}
                      {f.required && <span className="text-red-600"> *</span>}
                    </span>
                    <SuggestInput
                      className="input mt-1 w-full"
                      value={form[f.key]}
                      readOnly={f.key === 'serialNumber'}
                      disabled={f.key === 'serialNumber'}
                      onChange={(value) => setForm({ ...form, [f.key]: value })}
                      suggestions={suggestionsFor(f.key, popupNames, locations)}
                    />
                  </label>
                ))}
              </div>
              <div className="mt-4 flex gap-2">
                <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void handleSave()}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={saving}
                  onClick={() => {
                    setForm(null);
                    setMessage(null);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-sm">
              {INSTRUMENT_FIELDS.map((f) => (
                <div key={f.key} className="flex gap-2">
                  <dt className="text-gray-500 w-44 shrink-0">{f.label}</dt>
                  <dd className="text-gray-900">{item.display[f.key] || '—'}</dd>
                </div>
              ))}
            </dl>
          )}

          {message && (
            <p className={`mt-3 text-sm ${message.kind === 'error' ? 'text-red-600' : 'text-green-700'}`}>
              {message.text}
            </p>
          )}
        </div>

        <h2 className="text-lg font-semibold text-gray-900 mb-2">Photos</h2>
        <div className="card p-6 mb-6">
          {!item.instrument && (
            <p className="mb-3 text-sm text-gray-500">Save the instrument data (Edit → Save) before adding photos.</p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {PHOTO_KINDS.map(({ kind, label }) => {
              const photo = currentPhoto(item.instrument?.photos?.[kind] ?? []);
              return (
                <div key={kind}>
                  <div className="text-sm font-medium text-gray-700 mb-2">{label}</div>
                  {photo ? (
                    <a href={photo.url} target="_blank" rel="noopener noreferrer" title="Open full size">
                      <img src={photo.url} alt={label} className="w-full max-h-64 object-contain bg-gray-50 rounded" />
                    </a>
                  ) : (
                    <div className="w-full h-48 flex items-center justify-center bg-gray-100 rounded text-sm text-gray-400">
                      No photo
                    </div>
                  )}
                  {photo && <div className="mt-1 text-xs text-gray-500">Uploaded {formatUploadedAt(photo.uploadedAt)}</div>}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    ref={(el) => {
                      photoInputs.current[kind] = el;
                    }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = ''; // the same file can be chosen again
                      if (file) void handlePhotoChosen(kind, file);
                    }}
                  />
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={!item.instrument || uploadingKind !== null || deletingKind !== null}
                      onClick={() => photoInputs.current[kind]?.click()}
                    >
                      {uploadingKind === kind ? 'Uploading...' : photo ? 'Change photo' : 'Add photo'}
                    </button>
                    {isAdmin && photo && (
                      <button
                        type="button"
                        className="btn btn-secondary text-red-600"
                        disabled={uploadingKind !== null || deletingKind !== null}
                        onClick={() => void handlePhotoDelete(kind, label)}
                      >
                        {deletingKind === kind ? 'Deleting...' : 'Delete photo'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {photoMessage && <p className="mt-3 text-sm text-red-600">{photoMessage}</p>}
        </div>

        <h2 className="text-lg font-semibold text-gray-900 mb-2">Calibration status</h2>
        {latestRows.length === 0 ? (
          <div className="card p-6 mb-6 text-sm text-gray-500">No calibration recorded for this instrument yet.</div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-x-auto mb-6">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className={TH}>Calibration</th>
                  <th className={TH}>Certificate No.</th>
                  <th className={TH}>Calibration date</th>
                  <th className={TH}>Due date</th>
                  <th className={TH}>Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {latestRows.map((r) => (
                  <tr key={`${r.jobDocId}-${r.equipmentName}-${r.calibrationDate}-${r.certificateNumber}`}>
                    <td className="px-4 py-3 text-sm text-gray-900">{r.equipmentName || '—'}</td>
                    <td className={TD}>{r.certificateNumber || '—'}</td>
                    <td className={TD}>{formatDateDMY(r.calibrationDate)}</td>
                    <td className={TD}>{formatDateDMY(r.dueDate)}</td>
                    <td className="px-4 py-3 text-sm whitespace-nowrap">
                      <EquipmentStatusBadge status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h2 className="text-lg font-semibold text-gray-900">History</h2>
          <div className="flex flex-wrap items-center gap-3">
            {!item.instrument && (
              <span className="text-sm text-gray-500">Save the instrument data first to add work entries.</span>
            )}
            <button
              type="button"
              className="btn btn-secondary whitespace-nowrap"
              disabled={!item.instrument}
              onClick={() => navigate(`${instrumentPath}/logs/new`)}
            >
              Add work entry
            </button>
          </div>
        </div>

        {logMessage && (
          <p className={`mb-2 text-sm ${logMessage.kind === 'error' ? 'text-red-600' : 'text-green-700'}`}>
            {logMessage.text}
          </p>
        )}

        {historyItems.length === 0 ? (
          <div className="card p-6 text-sm text-gray-500">No calibration or work entry recorded for this instrument yet.</div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className={TH}>Date</th>
                  <th className={TH}>Work</th>
                  <th className={TH}>Certificate / Ref. No.</th>
                  <th className={TH}>Due date</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Details</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {historyItems.map((h) => {
                  if (h.source === 'calibration') {
                    const r = h.row;
                    return (
                      <tr key={`${r.jobDocId}-${r.equipmentName}-${r.calibrationDate}-${r.certificateNumber}`}>
                        <td className={TD}>{formatDateDMY(r.calibrationDate)}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{r.equipmentName || '—'}</td>
                        <td className={TD}>{r.certificateNumber || '—'}</td>
                        <td className={TD}>{formatDateDMY(r.dueDate)}</td>
                        <td className="px-4 py-3 text-sm whitespace-nowrap">
                          <EquipmentStatusBadge status={r.status} />
                        </td>
                        <td className="px-4 py-3 text-sm whitespace-nowrap">
                          <Link to={`/jobs/${encodeURIComponent(r.jobDocId)}`} className="text-primary-600 hover:underline">
                            {r.jobId}
                          </Link>
                        </td>
                      </tr>
                    );
                  }
                  const e = h.entry;
                  return (
                    <tr key={`log-${e.id}`}>
                      <td className={TD}>{formatDateDMY(e.date)}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {kindLabel(e)}
                        {e.revisions.length > 0 && (
                          <span className="ml-2 inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                            Edited
                          </span>
                        )}
                      </td>
                      <td className={TD}>{e.referenceNo || '—'}</td>
                      <td className={TD}>—</td>
                      <td className={TD}>{workStatusLabel(e.workStatus)}</td>
                      <td className="px-4 py-3 text-sm whitespace-nowrap">
                        <Link
                          to={`/customers/${encodeURIComponent(customerCode)}/instruments/${encodeURIComponent(serialKey)}/logs/${encodeURIComponent(e.id)}`}
                          className="btn btn-secondary"
                        >
                          Details
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
