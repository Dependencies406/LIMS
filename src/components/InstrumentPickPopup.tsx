import React, { useMemo, useState } from 'react';
import type { Equipment } from '../types';
import {
  INSTRUMENT_FIELDS,
  dossierKeyOf,
  missingRequiredFields,
  type InstrumentFields,
  type InstrumentListItem,
} from '../services/customerInstrumentList';
import { findInstrumentByDossierKey, saveCustomerInstrument } from '../services/customerInstrumentService';
import {
  filterInstrumentChoices,
  fillFromInstrument,
  storedSerialClash,
  type InstrumentFill,
} from '../utils/instrumentPick';
import { locationChoices, suggestionsFor } from '../utils/instrumentFieldSuggest';
import { useInstrumentPopupNames } from '../hooks/useInstrumentPopupNames';
import { SuggestInput } from './customers/SuggestInput';

interface InstrumentPickPopupProps {
  /** 1-based item number shown in the title. */
  itemNumber: number;
  /** The job's customer code; a registered instrument is saved under it. */
  customerCode: string;
  /** This customer's instruments (instrumentChoices), in that order. */
  items: InstrumentListItem[];
  loading: boolean;
  error: string;
  /** False while the stored instruments are not known (loading or failed): registering is off. */
  canRegister: boolean;
  /** The job item the popup was opened for (pre-fills the register form). */
  row: Equipment;
  /** 'list' = picked from the list (the Job form may ask first); 'register' = just saved. */
  onPick: (fill: InstrumentFill, source: 'list' | 'register') => void;
  onClose: () => void;
}

function registerFormFrom(row: Equipment): InstrumentFields {
  return {
    name: '',
    dossierNo: '',
    serialNumber: row.serialNumber ?? '',
    assetTag: row.assetTag ?? '',
    manufacturer: row.manufacturer ?? '',
    model: row.model ?? '',
    type: '',
    location: row.machineLocation ?? '',
    softwareName: '',
    softwareVersion: '',
  };
}

function trimmed(form: InstrumentFields): InstrumentFields {
  const out = { ...form };
  for (const f of INSTRUMENT_FIELDS) out[f.key] = form[f.key].trim();
  return out;
}

/**
 * Phase 68C — pick a job item's instrument from the customer's register, or
 * register a new one (saved at once, ruling R27). The box stops clicks so
 * nothing reaches the Job form behind it.
 */
export const InstrumentPickPopup: React.FC<InstrumentPickPopupProps> = ({
  itemNumber,
  customerCode,
  items,
  loading,
  error,
  canRegister,
  row,
  onPick,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const shown = useMemo(() => filterInstrumentChoices(items, query), [items, query]);
  const [form, setForm] = useState<InstrumentFields | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  // Phase 68G — register form pop-ups (R32): lists load when the form first opens.
  const popupNames = useInstrumentPopupNames(form !== null);
  const locations = useMemo(() => locationChoices(items), [items]);

  const close = () => {
    if (!saving) onClose();
  };

  const openRegister = () => {
    setForm(registerFormFrom(row));
    setMessage('');
  };

  const handleSave = async () => {
    if (!form || saving) return;
    const missing = missingRequiredFields(form);
    if (missing.length > 0) {
      setMessage(`Please fill in: ${missing.join(', ')}.`);
      return;
    }
    if (storedSerialClash(items, form.serialNumber)) {
      setMessage(`Serial No. "${form.serialNumber.trim()}" is already in this customer's register — pick it from the list.`);
      return;
    }
    setSaving(true);
    setMessage('');
    try {
      const clash = await findInstrumentByDossierKey(dossierKeyOf(form.dossierNo));
      if (clash) {
        setMessage(
          `Dossier No. "${form.dossierNo.trim()}" is already used by serial ${clash.serialNumber} of customer ${clash.customerCode}.`
        );
        setSaving(false);
        return;
      }
      await saveCustomerInstrument({ ...form, customerCode }, null);
      setSaving(false);
      // The service saves trimmed values; fill the row with those.
      onPick(fillFromInstrument(trimmed(form)), 'register');
    } catch (err) {
      console.error('Error saving instrument from the Job form:', err);
      setMessage('Could not save the instrument.');
      setSaving(false);
    }
  };

  let listMessage = '';
  if (loading) listMessage = 'Loading instruments…';
  else if (error) listMessage = error;
  else if (items.length === 0) listMessage = 'This customer has no instruments with a Serial No. yet.';
  else if (shown.length === 0) listMessage = `No instrument matches “${query.trim()}”.`;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]"
      onClick={close}
      data-testid="instrument-pick-backdrop"
    >
      <div
        className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 p-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={`Pick instrument — Item ${itemNumber}`}
      >
        <h3 className="text-base font-semibold text-gray-900 mb-3">Pick instrument — Item {itemNumber}</h3>

        {form === null ? (
          <>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Name or Serial No."
              autoFocus
              autoComplete="off"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
            <div className="mt-3 rounded-lg border border-gray-200">
              <div className="grid grid-cols-4 gap-2 border-b border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-gray-500">
                <span>Name</span>
                <span>Serial No.</span>
                <span>Manufacturer / Model</span>
                <span>Location</span>
              </div>
              <div className="max-h-80 overflow-y-auto" data-testid="instrument-pick-list">
                {listMessage ? (
                  <p className="px-3 py-4 text-sm text-gray-500">{listMessage}</p>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {shown.map((item) => (
                      <li key={item.serialKey}>
                        <button
                          type="button"
                          onClick={() => onPick(fillFromInstrument(item.display), 'list')}
                          className="grid w-full grid-cols-4 gap-2 px-3 py-2 text-left text-sm hover:bg-primary-50 focus:bg-primary-50 focus:outline-none"
                        >
                          <span className="min-w-0 break-words text-gray-900">
                            {item.display.name || '—'}
                            {item.missing.length > 0 && (
                              <span
                                className="ml-1.5 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800"
                                title={`Missing: ${item.missing.join(', ')}`}
                              >
                                Incomplete
                              </span>
                            )}
                          </span>
                          <span className="min-w-0 break-words font-mono text-gray-900">{item.display.serialNumber || '—'}</span>
                          <span className="min-w-0 break-words text-gray-700">
                            {[item.display.manufacturer, item.display.model].filter((v) => v.trim()).join(' / ') || '—'}
                          </span>
                          <span className="min-w-0 break-words text-gray-700">{item.display.location || '—'}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={openRegister}
                disabled={!canRegister}
                title={canRegister ? undefined : 'The register is not loaded yet'}
                className="rounded-lg border border-primary-300 bg-white px-3 py-2 text-sm font-medium text-primary-700 hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                + Register new instrument
              </button>
              <button
                type="button"
                onClick={close}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="mb-3 text-sm text-gray-600">
              Register a new instrument for customer {customerCode}. It is saved to the register at once.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {INSTRUMENT_FIELDS.map((f) => (
                <div key={f.key}>
                  <label htmlFor={`instrument-register-${f.key}`} className="block text-xs font-medium text-gray-700 mb-1">
                    {f.label}
                    {f.required ? ' *' : ''}
                  </label>
                  <SuggestInput
                    id={`instrument-register-${f.key}`}
                    value={form[f.key]}
                    onChange={(value) => setForm({ ...form, [f.key]: value })}
                    disabled={saving}
                    suggestions={suggestionsFor(f.key, popupNames, locations)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-gray-50"
                  />
                </div>
              ))}
            </div>
            {message && (
              <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                {message}
              </p>
            )}
            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setForm(null);
                  setMessage('');
                }}
                disabled={saving}
                className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40"
              >
                ← Back to list
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={close}
                  disabled={saving}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={saving}
                  className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save instrument'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
