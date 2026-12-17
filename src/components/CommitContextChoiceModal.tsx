/**
 * CommitContextChoiceModal.tsx
 *
 * App fix 8 (owner ruling, 2026-12-16): at Commit, the customer / item data the Draft captured
 * differ from the Job now. For each field the user chooses which value goes on the
 * certificate; nothing is chosen for them (no silent refresh, no silent keep).
 */
import React, { useState } from 'react';
import type { ContextChoices, ContextDifference, ContextSource } from '../services/commitContextDiff';

export const CommitContextChoiceModal: React.FC<{
  differences: ContextDifference[];
  busy: boolean;
  onCancel: () => void;
  onConfirm: (choices: ContextChoices) => void;
}> = ({ differences, busy, onCancel, onConfirm }) => {
  const [choices, setChoices] = useState<ContextChoices>({});
  const ready = differences.every((d) => choices[d.id] === 'draft' || choices[d.id] === 'job');
  const pick = (id: string, source: ContextSource) => setChoices((c) => ({ ...c, [id]: source }));
  const shown = (v: string) => (v.trim() === '' ? '(blank)' : v);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-label="Choose the certificate data">
      <div className="w-full max-w-2xl rounded-xl bg-white shadow-xl max-h-[90vh] overflow-auto">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">The Job's data changed after this Draft was made</h2>
          <p className="text-sm text-gray-600 mt-1">
            For each line, choose the value that goes on the certificate. Choosing "Job now" does not change the Job;
            choosing "Draft" does not change the Job either.
          </p>
        </div>
        <div className="px-5 py-4 space-y-4">
          {differences.map((d) => (
            <fieldset key={d.id} className="border border-gray-200 rounded-lg p-3" data-testid={`context-choice-${d.id}`}>
              <legend className="px-1 text-sm font-semibold text-gray-800">{d.label}</legend>
              <label className="flex items-start gap-2 text-sm py-1">
                <input type="radio" name={d.id} checked={choices[d.id] === 'draft'} onChange={() => pick(d.id, 'draft')} />
                <span>
                  <span className="font-medium">Draft (when it was made):</span> <span className="whitespace-pre-wrap">{shown(d.draftValue)}</span>
                </span>
              </label>
              <label className="flex items-start gap-2 text-sm py-1">
                <input type="radio" name={d.id} checked={choices[d.id] === 'job'} onChange={() => pick(d.id, 'job')} />
                <span>
                  <span className="font-medium">Job now:</span> <span className="whitespace-pre-wrap">{shown(d.jobValue)}</span>
                </span>
              </label>
            </fieldset>
          ))}
        </div>
        <div className="flex justify-end gap-2 px-5 pb-5">
          <button onClick={onCancel} disabled={busy} className="px-4 py-2 border border-gray-300 text-sm font-medium rounded-lg hover:bg-gray-50">
            Cancel
          </button>
          <button
            onClick={() => onConfirm(choices)}
            disabled={!ready || busy}
            className="px-5 py-2 bg-primary-600 text-white text-sm font-semibold rounded-lg hover:bg-primary-700 disabled:opacity-40"
          >
            {busy ? 'Committing…' : 'Commit with these values'}
          </button>
        </div>
      </div>
    </div>
  );
};
