import React, { useState, useEffect } from 'react';
// Type-only imports: erased at build, so neither emailService nor ./firebase
// loads with this modal. Save loads emailService with a dynamic import
// (SettingsPage.phase48g.test.tsx renders the page without mocking ./firebase).
import type { EmailSettingsInput, UpdateEmailSettingsResult } from '../services/emailService';
import { AlertTriangleIcon, CheckIcon, MailIcon } from './common';

const SAVE_FAILED = 'The e-mail settings could not be saved. Please try again.';

interface EmailSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** The saved settings, or null when there are none yet. */
  current: EmailSettingsInput | null;
  /** Called after a successful save; the page closes the modal. */
  onSaved: (result: UpdateEmailSettingsResult) => void;
}

/**
 * Phase 98A2 — Settings → Email → Sender E-mail. Saves through the
 * updateEmailSettings Cloud Function, which tests a new sender before saving.
 */
export const EmailSettingsModal: React.FC<EmailSettingsModalProps> = ({
  isOpen,
  onClose,
  current,
  onSaved,
}) => {
  const [senderEmail, setSenderEmail] = useState('');
  const [systemName, setSystemName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSenderEmail(current?.senderEmail ?? '');
      setSystemName(current?.systemName ?? '');
      setError('');
    }
  }, [isOpen, current]);

  const canSave = !saving && senderEmail.trim() !== '' && systemName.trim() !== '';

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    setError('');
    let emailService: typeof import('../services/emailService') | null = null;
    try {
      emailService = await import('../services/emailService');
      const result = await emailService.updateEmailSettings({
        senderEmail: senderEmail.trim(),
        systemName: systemName.trim(),
      });
      onSaved(result);
    } catch (err) {
      setError(emailService ? emailService.callableErrorMessage(err, SAVE_FAILED) : SAVE_FAILED);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (saving) return;
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal" onClick={handleCancel}>
      <div className="modal-content max-w-lg" onClick={e => e.stopPropagation()}>

        {/* ── Header ─────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
              <MailIcon className="w-4 h-4 text-blue-600" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-gray-900 leading-tight">Sender E-mail</h2>
              <p className="text-xs text-gray-400 mt-0.5">The address e-mails are sent from, and the system name</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={handleCancel}
              disabled={saving}
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!canSave}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {saving ? (
                <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              ) : (
                <CheckIcon className="w-3.5 h-3.5" />
              )}
              {saving ? 'Testing and saving…' : 'Save'}
            </button>
          </div>
        </div>

        {/* ── Body ───────────────────────────────────────────── */}
        <div className="p-5 space-y-5">

          {error && (
            <div role="alert" className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-lg p-3">
              <AlertTriangleIcon className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-700">{error}</p>
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="email-settings-sender" className="block text-xs font-medium text-gray-600">Sender e-mail</label>
              <input
                id="email-settings-sender"
                type="email"
                value={senderEmail}
                onChange={e => setSenderEmail(e.target.value)}
                className="input w-full text-sm"
                placeholder="lab@example.com"
                autoComplete="off"
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="email-settings-system-name" className="block text-xs font-medium text-gray-600">System name</label>
              <input
                id="email-settings-system-name"
                type="text"
                value={systemName}
                onChange={e => setSystemName(e.target.value)}
                className="input w-full text-sm"
                placeholder="LAB LIMS"
                autoComplete="off"
                disabled={saving}
              />
            </div>
          </div>

          {/* ── Footer note ──────────────────────────────────── */}
          <p className="text-[11px] text-gray-400 leading-relaxed">
            Changing the sender first sends a test e-mail from the new address to your own login e-mail.
            Nothing is saved if that fails. The Gmail App Password is set by the installer and must belong
            to the new address.
          </p>
        </div>
      </div>
    </div>
  );
};
