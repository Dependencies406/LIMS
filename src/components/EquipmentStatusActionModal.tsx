/**
 * EquipmentStatusActionModal.tsx
 *
 * App fixes 17 and 26 (owner, 2026-12-16): the Admin's "Return to service" (Out of Service /
 * Halted -> back in service, with a reason and the check evidence) and "Undo retirement"
 * (with a reason). Both are logged in equipmentControl/{id}/statusChanges with who and when.
 */
import React, { useState } from 'react';

export type EquipmentStatusAction = 'return_to_service' | 'undo_retirement';

const TEXT: Record<EquipmentStatusAction, { title: string; intro: string; confirm: string }> = {
  return_to_service: {
    title: 'Return to service',
    intro:
      'The equipment goes back into service. Its new status follows the next calibration due date (Active, Due Soon or Overdue). ' +
      'Give the reason and attach the check evidence (for example the intermediate check record). The file is kept under Documents as a Verification.',
    confirm: 'Return to service',
  },
  undo_retirement: {
    title: 'Undo retirement',
    intro:
      'The retirement is undone. The new status follows the next calibration due date (Active, Due Soon or Overdue). ' +
      'A dated line with your reason is added to the notes.',
    confirm: 'Undo retirement',
  },
};

export const EquipmentStatusActionModal: React.FC<{
  action: EquipmentStatusAction;
  equipmentId: string;
  onCancel: () => void;
  onConfirm: (reason: string, evidence: File | null) => Promise<void>;
}> = ({ action, equipmentId, onCancel, onConfirm }) => {
  const [reason, setReason] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const text = TEXT[action];
  const needsEvidence = action === 'return_to_service';
  const ready = reason.trim() !== '' && (!needsEvidence || file !== null);

  async function submit() {
    if (!ready || saving) return;
    setSaving(true);
    try {
      await onConfirm(reason.trim(), file);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-label={text.title}>
      <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">
            {text.title} — <span className="font-mono">{equipmentId}</span>
          </h2>
        </div>
        <div className="px-5 py-4 space-y-3">
          <p className="text-sm text-gray-600">{text.intro}</p>
          <label className="block text-xs font-semibold text-gray-600">
            Reason <span className="text-red-500">*</span>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              className="mt-1.5 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              data-testid="status-action-reason"
            />
          </label>
          {needsEvidence && (
            <label className="block text-xs font-semibold text-gray-600">
              Check evidence <span className="text-red-500">*</span>
              <input
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="mt-1.5 block w-full text-sm"
                data-testid="status-action-evidence"
              />
            </label>
          )}
        </div>
        <div className="flex justify-end gap-2 px-5 pb-5">
          <button
            onClick={onCancel}
            disabled={saving}
            className="px-4 py-2 border border-gray-300 text-sm font-medium rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={!ready || saving}
            className="px-5 py-2 bg-primary-600 text-white text-sm font-semibold rounded-lg hover:bg-primary-700 disabled:opacity-40"
          >
            {saving ? 'Saving…' : text.confirm}
          </button>
        </div>
      </div>
    </div>
  );
};
