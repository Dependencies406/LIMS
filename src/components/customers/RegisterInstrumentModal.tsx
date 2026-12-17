import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { serialKeyOf } from '../../services/customerEquipmentHistory';
import {
  INSTRUMENT_FIELDS,
  dossierKeyOf,
  missingRequiredFields,
  type InstrumentFields,
  type InstrumentListItem,
} from '../../services/customerInstrumentList';
import { findInstrumentByDossierKey, saveCustomerInstrument } from '../../services/customerInstrumentService';
import { storedSerialClash } from '../../utils/instrumentPick';
import { locationChoices, suggestionsFor } from '../../utils/instrumentFieldSuggest';
import { useInstrumentPopupNames } from '../../hooks/useInstrumentPopupNames';
import { SuggestInput } from './SuggestInput';

interface RegisterInstrumentModalProps {
  customerCode: string;
  customerName: string;
  /** This customer's instrument list (buildInstrumentList items), for the Serial No. check. */
  items: InstrumentListItem[];
  onClose: () => void;
}

const EMPTY_FORM: InstrumentFields = {
  name: '',
  dossierNo: '',
  serialNumber: '',
  assetTag: '',
  manufacturer: '',
  model: '',
  type: '',
  location: '',
  softwareName: '',
  softwareVersion: '',
};

/**
 * Phase 68E — register a customer's instrument from the customer page (R29):
 * the same ten fields and checks as "+ Register new instrument" in the Job
 * form. After saving, the new instrument's page opens (R30).
 */
export const RegisterInstrumentModal: React.FC<RegisterInstrumentModalProps> = ({
  customerCode,
  customerName,
  items,
  onClose,
}) => {
  const navigate = useNavigate();
  const [form, setForm] = useState<InstrumentFields>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const title = `Register instrument — ${customerName}`;
  // Phase 68G — pop-ups (R32): Pop-up List names, and this customer's Locations (R38, R40).
  const popupNames = useInstrumentPopupNames(true);
  const locations = useMemo(() => locationChoices(items), [items]);

  const close = () => {
    if (!saving) onClose();
  };

  const handleSave = async () => {
    if (saving) return;
    const missing = missingRequiredFields(form);
    if (missing.length > 0) {
      setMessage(`Please fill in: ${missing.join(', ')}.`);
      return;
    }
    if (storedSerialClash(items, form.serialNumber)) {
      setMessage(`Serial No. "${form.serialNumber.trim()}" is already in this customer's register.`);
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
      navigate(
        `/customers/${encodeURIComponent(customerCode)}/instruments/${encodeURIComponent(serialKeyOf(form.serialNumber))}`
      );
    } catch (err) {
      console.error('Error registering instrument from the customer page:', err);
      setMessage('Could not save the instrument.');
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]"
      // App fix 14 (2026-12-16): a click outside no longer closes the window; use × or Cancel.
      data-testid="register-instrument-backdrop"
    >
      <div
        className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 p-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={title}
      >
        <h3 className="text-base font-semibold text-gray-900 mb-3">{title}</h3>
        <p className="mb-3 text-sm text-gray-600">
          Register a new instrument for customer {customerCode}. It is saved to the register at once.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {INSTRUMENT_FIELDS.map((f) => (
            <div key={f.key}>
              <label htmlFor={`customer-register-${f.key}`} className="block text-xs font-medium text-gray-700 mb-1">
                {f.label}
                {f.required ? ' *' : ''}
              </label>
              <SuggestInput
                id={`customer-register-${f.key}`}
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
        <div className="mt-4 flex items-center justify-end gap-2">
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
    </div>
  );
};
