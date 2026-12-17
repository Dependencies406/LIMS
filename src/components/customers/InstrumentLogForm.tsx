import React, { useEffect, useState } from 'react';
import {
  LOG_INPUT_KEYS,
  LOG_KINDS,
  OTHER_LABEL_FIELD,
  WORK_STATUSES,
  cleanLogInput,
  formatFileSize,
  isAcceptedAttachment,
  kindLabel,
  missingLogFields,
  workStatusLabel,
  type LogEntry,
  type LogInput,
} from '../../services/customerInstrumentLog';
import { addLogAttachment, createInstrumentLog, updateInstrumentLog } from '../../services/customerInstrumentLogService';
import { formatDateDMY } from '../../services/customerEquipmentHistory';

const ATTACHMENT_ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.heic';

// Phase 77 work note look: fields on an underline, small caption below, tap targets >= 40 px.
const LINE_FIELD =
  'block w-full min-h-[40px] border-0 border-b border-gray-400 bg-transparent px-1 py-2 text-gray-900 rounded-none focus:outline-none focus:border-primary-600 disabled:text-gray-500';
const CAPTION = 'block mt-1 text-xs text-gray-500';
const PRINTED = 'block min-h-[40px] border-b border-gray-400 px-1 py-2 text-gray-900';
const TICK_BOX =
  "flex h-6 w-6 shrink-0 items-center justify-center border-2 border-gray-500 bg-white text-sm font-bold text-primary-700 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-400 peer-checked:border-primary-600 peer-checked:after:content-['✓']";
// App fix 15 (2026-12-16): `relative` keeps the hidden (sr-only, absolute) input inside its label, so
// ticking a box near the bottom no longer scrolls the page to the input's far-away spot.
const TICK_LABEL = 'relative flex min-h-[40px] cursor-pointer items-center gap-2 pr-3 text-sm text-gray-900';
// Ruled lines drawn with CSS (no image): one line every 32 px, scrolling with the text.
const RULED_STYLE: React.CSSProperties = {
  backgroundImage:
    'repeating-linear-gradient(to bottom, transparent 0, transparent 31px, #cbd5e1 31px, #cbd5e1 32px)',
  backgroundAttachment: 'local',
  lineHeight: '32px',
};

const Required: React.FC = () => <span className="text-red-600"> *</span>;

const Section: React.FC<{ number: number; title: string; children: React.ReactNode }> = ({ number, title, children }) => (
  <section className="mt-6">
    <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-gray-800">
      <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-gray-700 text-xs">
        {number}
      </span>
      {title}
    </h3>
    <div className="mt-3 pl-0 sm:pl-8">{children}</div>
  </section>
);

/** True when the cleaned values differ in any field. */
function inputDiffers(a: LogInput, b: LogInput): boolean {
  const ca = cleanLogInput(a);
  const cb = cleanLogInput(b);
  return LOG_INPUT_KEYS.some((key) => ca[key] !== cb[key]);
}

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
  /** The "printed" top block of the work note (Phase 77). */
  header: { customerLabel: string; instrumentName: string; serialNumber: string };
  /** Called once the save is over (the form should then close); the message is for the page to show. */
  onDone: (result: { logId: string | null; message: LogFormMessage }) => void;
  onCancel: () => void;
  /** True while something was typed or a file chosen that is not saved yet (Phase 77). */
  onDirtyChange?: (dirty: boolean) => void;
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
  header,
  onDone,
  onCancel,
  onDirtyChange,
}) => {
  const [startInput] = useState<LogInput>(() =>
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
  const [input, setInput] = useState<LogInput>(startInput);
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<LogFormMessage | null>(null);
  // Phase 77: "Check and save" shows a summary first; only its Save writes (D2).
  const [confirming, setConfirming] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const existingFiles = entry ? entry.attachments.map((a) => a.name) : [];

  const dirty = !isSaved && (files.length > 0 || inputDiffers(input, startInput));
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  const handleCheck = () => {
    const missing = missingLogFields(input);
    if (missing.length > 0) {
      setMessage({ kind: 'error', text: `Please fill in: ${missing.join(', ')}.` });
      return;
    }
    setMessage(null);
    setConfirming(true);
  };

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
    // The entry is saved: nothing left to lose, so report "not dirty" before leaving (Phase 77).
    setIsSaved(true);
    onDirtyChange?.(false);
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

  const locked = confirming || saving;
  const statusTicks = WORK_STATUSES.filter((s) => s.status !== '');

  return (
    <div className="card mb-4 border border-gray-300 p-4 sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-gray-800 pb-2">
        <h1 className="text-2xl font-bold tracking-wide text-gray-900">Work note</h1>
        <div className="text-sm font-medium text-gray-600">{entry ? 'Edit work entry' : 'New work entry'}</div>
      </div>

      {/* The "printed" part of the sheet: not editable here. */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <span className={PRINTED}>{header.customerLabel || '—'}</span>
          <span className={CAPTION}>Customer</span>
        </div>
        <div>
          <span className={PRINTED}>{header.instrumentName || '—'}</span>
          <span className={CAPTION}>Instrument</span>
        </div>
        <div>
          <span className={PRINTED}>{header.serialNumber || '—'}</span>
          <span className={CAPTION}>Serial No.</span>
        </div>
      </div>

      <fieldset disabled={locked} className="min-w-0">
        <Section number={1} title="Date and type of work">
          <label className="block max-w-xs">
            <input
              type="date"
              className={LINE_FIELD}
              value={input.date}
              onChange={(e) => setField('date', e.target.value)}
            />
            <span className={CAPTION}>
              Date
              <Required />
            </span>
          </label>
          <div className="mt-4" role="radiogroup" aria-labelledby="work-note-type">
            <div className="flex flex-wrap gap-x-2">
              {LOG_KINDS.map((k) => (
                <label key={k.kind} className={TICK_LABEL}>
                  <input
                    type="radio"
                    name="work-note-type"
                    value={k.kind}
                    className="peer sr-only"
                    checked={input.kind === k.kind}
                    onChange={() => setField('kind', k.kind)}
                  />
                  <span className={TICK_BOX} aria-hidden="true" />
                  {k.label}
                </label>
              ))}
            </div>
            <span id="work-note-type" className={CAPTION}>
              Type
              <Required />
            </span>
          </div>
          {input.kind === 'other' && (
            <label className="mt-3 block max-w-md">
              <input
                type="text"
                className={LINE_FIELD}
                value={input.otherLabel}
                onChange={(e) => setField('otherLabel', e.target.value)}
              />
              <span className={CAPTION}>
                {OTHER_LABEL_FIELD}
                <Required />
              </span>
            </label>
          )}
        </Section>

        <Section number={2} title="What was done">
          <label className="block">
            <textarea
              className="block w-full resize-y border-0 border-b border-gray-400 bg-transparent px-1 text-gray-900 focus:outline-none focus:border-primary-600"
              style={RULED_STYLE}
              rows={5}
              value={input.description}
              onChange={(e) => setField('description', e.target.value)}
            />
            <span className={CAPTION}>
              Description
              <Required />
            </span>
          </label>
        </Section>

        <Section number={3} title="Reference and status">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <input
                type="text"
                className={LINE_FIELD}
                placeholder="Service report / quotation / PO"
                value={input.referenceNo}
                onChange={(e) => setField('referenceNo', e.target.value)}
              />
              <span className={CAPTION}>Reference No.</span>
            </label>
            <div role="group" aria-labelledby="work-note-status">
              <div className="flex flex-wrap gap-x-2">
                {statusTicks.map((s) => (
                  <label key={s.status} className={TICK_LABEL}>
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={input.workStatus === s.status}
                      // one tick at most; clicking the ticked box clears it ('' = not stated)
                      onChange={(e) => setField('workStatus', e.target.checked ? s.status : '')}
                    />
                    <span className={TICK_BOX} aria-hidden="true" />
                    {s.label}
                  </label>
                ))}
              </div>
              <span id="work-note-status" className={CAPTION}>
                Work status
              </span>
            </div>
          </div>
        </Section>

        <Section number={4} title="Attached files">
          <input
            type="file"
            multiple
            accept={ATTACHMENT_ACCEPT}
            aria-label="Files"
            className="block min-h-[40px] text-sm"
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
                <li key={`${f.name}-${i}`} className="flex items-center gap-2">
                  <span>
                    {f.name} ({formatFileSize(f.size)})
                  </span>
                  {/* App fix 15 (2026-12-16): a chosen file can be taken off before saving. */}
                  <button
                    type="button"
                    className="text-xs text-red-600 hover:underline"
                    aria-label={`Remove ${f.name}`}
                    onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </fieldset>

      {/* Signature line (R20: filled in automatically, not editable). */}
      <div className="mt-8 max-w-sm">
        <span className={`${PRINTED} italic`}>{input.performedBy || '—'}</span>
        <span className={CAPTION}>Performed by (filled in automatically)</span>
      </div>

      {message && (
        <p className={`mt-4 text-sm ${message.kind === 'error' ? 'text-red-600' : 'text-green-700'}`}>{message.text}</p>
      )}

      {confirming ? (
        <div className="mt-6 rounded border-2 border-gray-800 bg-gray-50 p-4" role="region" aria-label="Save this work entry?">
          <h2 className="text-base font-semibold text-gray-900">Save this work entry?</h2>
          <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
            <div className="flex gap-2">
              <dt className="w-32 shrink-0 text-gray-500">Date</dt>
              <dd className="text-gray-900">{formatDateDMY(input.date)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-32 shrink-0 text-gray-500">Type</dt>
              <dd className="text-gray-900">{kindLabel(cleanLogInput(input))}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-32 shrink-0 text-gray-500">Work status</dt>
              <dd className="text-gray-900">{workStatusLabel(input.workStatus)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-32 shrink-0 text-gray-500">Reference No.</dt>
              <dd className="text-gray-900">{input.referenceNo.trim() || '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-32 shrink-0 text-gray-500">Files</dt>
              <dd className="text-gray-900">{files.length === 0 ? 'No new files' : `${files.length} to attach`}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-secondary min-h-[40px]"
              disabled={saving}
              onClick={() => setConfirming(false)}
            >
              Back to edit
            </button>
            <button type="button" className="btn btn-primary min-h-[40px]" disabled={saving} onClick={() => void handleSave()}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" className="btn btn-ghost min-h-[40px]" disabled={saving} onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary min-h-[40px]" disabled={saving} onClick={handleCheck}>
            Check and save
          </button>
        </div>
      )}
    </div>
  );
};
