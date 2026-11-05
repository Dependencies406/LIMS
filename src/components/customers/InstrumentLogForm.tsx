import React, { useState } from 'react';
import {
  LOG_KINDS,
  OTHER_LABEL_FIELD,
  WORK_STATUSES,
  formatFileSize,
  isAcceptedAttachment,
  missingLogFields,
  type LogEntry,
  type LogInput,
} from '../../services/customerInstrumentLog';
import { addLogAttachment, createInstrumentLog, updateInstrumentLog } from '../../services/customerInstrumentLogService';

const LABEL = 'block text-sm font-medium text-gray-700';
const ATTACHMENT_ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.heic';

export interface LogFormMessage {
  kind: 'ok' | 'error';
  text: string;
}

/** Today as YYYY-MM-DD in local time (the default date of a new work entry). */
function todayLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

interface InstrumentLogFormProps {
  /** The entry being edited, or null to add a new one. */
  entry: LogEntry | null;
  /** The stored instrument a new entry belongs to (needed to add). */
  instrument: { id: string; customerCode: string } | null;
  /** "Performed by" of a new entry: the name of the account adding it (R20). Not editable. */
  performedBy: string;
  /** Called once the save is over (the form should then close); the message is for the page to show. */
  onDone: (result: { logId: string | null; message: LogFormMessage }) => void;
  onCancel: () => void;
}

/**
 * The add/edit work entry form (moved out of the instrument page in Phase 68D).
 * Files are uploaded on Save. "Performed by" is read-only: new entries get the
 * adding account's name (R20); an edit keeps the stored value.
 */
export const InstrumentLogForm: React.FC<InstrumentLogFormProps> = ({
  entry,
  instrument,
  performedBy,
  onDone,
  onCancel,
}) => {
  const [input, setInput] = useState<LogInput>(
    entry
      ? {
          date: entry.date,
          kind: entry.kind,
          otherLabel: entry.otherLabel,
          description: entry.description,
          performedBy: entry.performedBy,
          referenceNo: entry.referenceNo,
          workStatus: entry.workStatus,
        }
      : {
          date: todayLocal(),
          kind: '',
          otherLabel: '',
          description: '',
          performedBy,
          referenceNo: '',
          workStatus: '',
        }
  );
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<LogFormMessage | null>(null);
  const existingFiles = entry ? entry.attachments.map((a) => a.name) : [];

  const setField = (key: keyof LogInput, value: string) => setInput((f) => ({ ...f, [key]: value }));

  const handleFilesChosen = (chosen: File[]) => {
    const refused = chosen.filter((f) => !isAcceptedAttachment(f));
    const accepted = chosen.filter((f) => isAcceptedAttachment(f));
    setFiles((f) => [...f, ...accepted]);
    setMessage(
      refused.length > 0
        ? {
            kind: 'error',
            text: `Not added (only PDF, JPG/PNG/HEIC photo, Word or Excel up to 20 MB): ${refused.map((f) => f.name).join(', ')}.`,
          }
        : null
    );
  };

  const handleSave = async () => {
    if (!entry && !instrument) return;
    const missing = missingLogFields(input);
    if (missing.length > 0) {
      setMessage({ kind: 'error', text: `Please fill in: ${missing.join(', ')}.` });
      return;
    }
    setSaving(true);
    setMessage(null);
    let saved: { logId: string; changed: boolean };
    try {
      saved = entry
        ? { logId: entry.id, changed: await updateInstrumentLog(entry.id, input) }
        : { logId: await createInstrumentLog(instrument!.id, instrument!.customerCode, input), changed: true };
    } catch (err) {
      console.error('Error saving work entry:', err);
      setMessage({ kind: 'error', text: 'Could not save the work entry. Please try again.' });
      setSaving(false);
      return;
    }
    // One file at a time; a failed file does not undo the entry.
    const failed: string[] = [];
    for (const file of files) {
      try {
        await addLogAttachment(saved.logId, file);
      } catch (err) {
        console.error('Error uploading work entry file:', err);
        failed.push(file.name);
      }
    }
    setSaving(false);
    if (failed.length > 0) {
      onDone({
        logId: saved.logId,
        message: {
          kind: 'error',
          text: `The entry was saved, but these files could not be uploaded: ${failed.join(', ')}. Use Edit to add them again.`,
        },
      });
    } else if (!saved.changed && files.length === 0) {
      onDone({ logId: saved.logId, message: { kind: 'ok', text: 'No changes to save.' } });
    } else {
      onDone({ logId: saved.logId, message: { kind: 'ok', text: 'Work entry saved.' } });
    }
  };

  return (
    <div className="card p-6 mb-4">
      <h3 className="text-base font-semibold text-gray-900 mb-3">{entry ? 'Edit work entry' : 'Add work entry'}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block">
          <span className={LABEL}>
            Date<span className="text-red-600"> *</span>
          </span>
          <input
            type="date"
            className="input mt-1 w-full"
            value={input.date}
            onChange={(e) => setField('date', e.target.value)}
          />
        </label>
        <label className="block">
          <span className={LABEL}>
            Type<span className="text-red-600"> *</span>
          </span>
          <select className="input mt-1 w-full" value={input.kind} onChange={(e) => setField('kind', e.target.value)}>
            <option value="">Choose...</option>
            {LOG_KINDS.map((k) => (
              <option key={k.kind} value={k.kind}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        {input.kind === 'other' && (
          <label className="block">
            <span className={LABEL}>
              {OTHER_LABEL_FIELD}
              <span className="text-red-600"> *</span>
            </span>
            <input
              type="text"
              className="input mt-1 w-full"
              value={input.otherLabel}
              onChange={(e) => setField('otherLabel', e.target.value)}
            />
          </label>
        )}
        <label className="block">
          <span className={LABEL}>Performed by</span>
          <input
            type="text"
            className="input mt-1 w-full"
            value={input.performedBy}
            readOnly
            disabled
            title="Filled in automatically"
          />
        </label>
        <label className="block">
          <span className={LABEL}>Reference No.</span>
          <input
            type="text"
            className="input mt-1 w-full"
            placeholder="Service report / quotation / PO"
            value={input.referenceNo}
            onChange={(e) => setField('referenceNo', e.target.value)}
          />
        </label>
        <label className="block">
          <span className={LABEL}>Work status</span>
          <select
            className="input mt-1 w-full"
            value={input.workStatus}
            onChange={(e) => setField('workStatus', e.target.value)}
          >
            {WORK_STATUSES.map((s) => (
              <option key={s.status} value={s.status}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className={LABEL}>
            Description<span className="text-red-600"> *</span>
          </span>
          <textarea
            className="input mt-1 w-full"
            rows={3}
            value={input.description}
            onChange={(e) => setField('description', e.target.value)}
          />
        </label>
        <div className="sm:col-span-2">
          <span className={LABEL}>Files</span>
          <input
            type="file"
            multiple
            accept={ATTACHMENT_ACCEPT}
            className="mt-1 block text-sm"
            disabled={saving}
            onChange={(e) => {
              const chosen = Array.from(e.target.files ?? []);
              e.target.value = ''; // more files can be chosen again
              if (chosen.length > 0) handleFilesChosen(chosen);
            }}
          />
          <p className="mt-1 text-xs text-gray-500">PDF, JPG/PNG/HEIC photo, Word or Excel, up to 20 MB each.</p>
          {existingFiles.length > 0 && (
            <p className="mt-1 text-sm text-gray-600">Already attached: {existingFiles.join(', ')}</p>
          )}
          {files.length > 0 && (
            <ul className="mt-1 text-sm text-gray-700">
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`}>
                  {f.name} ({formatFileSize(f.size)})
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {message && (
        <p className={`mt-3 text-sm ${message.kind === 'error' ? 'text-red-600' : 'text-green-700'}`}>{message.text}</p>
      )}
      <div className="mt-4 flex gap-2">
        <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void handleSave()}>
          {saving ? 'Saving...' : 'Save'}
        </button>
        <button type="button" className="btn btn-ghost" disabled={saving} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
};
