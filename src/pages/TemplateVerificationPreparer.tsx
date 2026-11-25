/**
 * TemplateVerificationPreparer.tsx
 *
 * Phase 80I2B Task 2b (owner rulings V78, V80, V81): the preparer's part of a
 * verification draft whose sample is confirmed: the calculator used, the
 * Platform Validation Report, and the preparer's signature.
 * TemplateVerificationPage.tsx shows this section right after the hand-entry
 * section, under the same condition.
 *
 *   - Both texts are typed by the preparer (V78, V80: free text, 1-300
 *     characters after trimming, as setCalculator / setPlatformValidationReport
 *     check). A box whose text differs from the stored value is unsaved.
 *   - Sign as preparer is disabled while signBlockers gives a reason, every
 *     reason written under it (V81: a blank Position blocks). The signature is
 *     drawn in RecordSignOffModal, name and Position read-only; it is measured
 *     against preparedSignatureRoom before the service is called.
 *
 * BLIND (V52): the plan is read only by signBlockers (stepNo and number step);
 * no value the app calculated is rendered here.
 *
 * Firestore only through templateVerificationService.
 */

import React, { useMemo, useState } from 'react';
import { templateVerificationService } from '../services/templateVerificationService';
import {
  CALCULATOR_TEXT_NAME,
  PLATFORM_REPORT_TEXT_NAME,
  PREPARER_TEXT,
  PREPARER_TEXT_MAX_LENGTH as MAX_VERIFICATION_TEXT_LENGTH,
  preparedSignatureRoom,
  signBlockers,
} from '../services/templateVerification/preparerModel';
import { RecordSignOffModal } from '../modules/recorder/components/RecordSignOffModal';
import { useToast } from '../hooks/useToast';
import type { DigitalSignature } from '../types';
import type { HandEntry, TemplateVerification } from '../types/templateVerification';

const BUTTON = 'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-40';
const PRIMARY = `${BUTTON} bg-primary-600 text-white hover:bg-primary-700`;
const SECONDARY = `${BUTTON} border border-gray-200 text-gray-700 hover:bg-gray-50`;

/** The sentences this section writes besides signBlockers' (docs/PHASE_80I2B_RESULT.md section 6). */
export const PREPARER_SECTION_TEXT = {
  calculatorHint: 'The calculator must display at least 10 digits.',
  platformReportHint: 'The Platform Validation Report this verification relies on, e.g. its file name and date.',
  blank: 'Type the text first.',
  unchanged: 'There is no unsaved change.',
} as const;

const messageOf = (e: any): string => e?.message ?? String(e);

/** One of the two texts: its box, its hint, its count and its Save / Discard. */
const TextField: React.FC<{
  title: string;
  hint: string;
  stored: string | null;
  typed: string | null;
  onType: (text: string | null) => void;
  saveLabel: string;
  onSave: () => void;
  permissionReason: string | null;
  busy: boolean;
}> = ({ title, hint, stored, typed, onType, saveLabel, onSave, permissionReason, busy }) => {
  const text = typed ?? stored ?? '';
  const unsaved = typed !== null && typed !== (stored ?? '');
  const length = text.trim().length;
  const tooLong = length > MAX_VERIFICATION_TEXT_LENGTH;
  const saveReason =
    permissionReason ??
    (length === 0
      ? PREPARER_SECTION_TEXT.blank
      : tooLong
        ? `The text is ${length} characters, over the ${MAX_VERIFICATION_TEXT_LENGTH} allowed.`
        : !unsaved
          ? PREPARER_SECTION_TEXT.unchanged
          : null);
  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-800">
        {title}
        <input
          type="text"
          className={`input text-sm mt-1 w-full ${tooLong ? 'border-red-400' : ''}`}
          value={text}
          disabled={permissionReason !== null || busy}
          onChange={(e) => onType(e.target.value)}
        />
      </label>
      <p className="text-xs text-gray-500">{hint}</p>
      <p className={`text-xs ${tooLong ? 'text-red-600' : 'text-gray-400'}`} data-testid={`${saveLabel}-count`}>
        {length} of {MAX_VERIFICATION_TEXT_LENGTH} characters
      </p>
      <div className="flex items-center gap-2 flex-wrap">
        <button type="button" className={SECONDARY} onClick={onSave} disabled={busy || saveReason !== null}>
          {saveLabel}
        </button>
        <button type="button" className={SECONDARY} onClick={() => onType(null)} disabled={busy || !unsaved}>
          Discard
        </button>
        {saveReason !== null && <span className="text-xs text-gray-500">{saveReason}</span>}
        {unsaved && <span className="text-xs text-amber-700">Unsaved</span>}
      </div>
    </div>
  );
};

export const PreparerSection: React.FC<{
  record: TemplateVerification;
  /** The hand values the hand-entry section loaded; null while not loaded. */
  entries: HandEntry[] | null;
  canPrepare: boolean;
  uid: string;
  signerName: string;
  signerPosition: string;
  onChanged: () => Promise<void>;
}> = ({ record, entries, canPrepare, uid, signerName, signerPosition, onChanged }) => {
  const { success, error: showError } = useToast();
  const [calculator, setCalculator] = useState<string | null>(null);
  const [report, setReport] = useState<string | null>(null);
  const [working, setWorking] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);

  const busy = working !== null;
  const permissionReason = canPrepare ? null : PREPARER_TEXT.noPermission;
  const calculatorUnsaved = calculator !== null && calculator !== (record.calculatorUsed ?? '');
  const reportUnsaved = report !== null && report !== (record.platformValidationReport ?? '');

  const room = useMemo(
    () =>
      uid
        ? preparedSignatureRoom(record, uid, {
            signerName,
            ...(signerPosition ? { signerPosition } : {}),
            signedDate: new Date(),
          })
        : 0,
    [record, uid, signerName, signerPosition],
  );
  const blockers = signBlockers({
    record,
    entries,
    uid,
    canPrepare,
    signerPosition,
    unsavedTexts: [...(calculatorUnsaved ? [CALCULATOR_TEXT_NAME] : []), ...(reportUnsaved ? [PLATFORM_REPORT_TEXT_NAME] : [])],
    room,
    busy,
  });

  /** One service call; a refusal is shown on the section and in a 10 s toast; the typed texts stay. */
  const run = async (workingText: string, action: () => Promise<unknown>, done: string, onSuccess: () => void): Promise<boolean> => {
    setWorking(workingText);
    setRefusal(null);
    let ok = false;
    try {
      await action();
      onSuccess();
      success(done);
      ok = true;
    } catch (e: any) {
      const message = messageOf(e);
      setRefusal(message);
      showError(message, 10000);
    }
    try {
      await onChanged();
    } finally {
      setWorking(null);
    }
    return ok;
  };

  const saveCalculator = () => {
    const text = calculator ?? '';
    run('Saving the calculator used...', () => templateVerificationService.setCalculator(record.id, text, uid), 'Calculator used saved.', () =>
      setCalculator(null),
    );
  };

  const saveReport = () => {
    const text = report ?? '';
    run(
      'Saving the Platform Validation Report...',
      () => templateVerificationService.setPlatformValidationReport(record.id, text, uid),
      'Platform Validation Report saved.',
      () => setReport(null),
    );
  };

  const sign = async (signature: DigitalSignature) => {
    if (!uid) return;
    // Measured again with the signature as it will be stored (the date is the signing moment).
    const { signatureData, ...parts } = signature;
    const signatureRoom = preparedSignatureRoom(record, uid, parts);
    if (signatureData.length > signatureRoom) {
      const message =
        `The signature is ${signatureData.length.toLocaleString('en-US')} characters, but this verification record ` +
        `can hold at most ${signatureRoom.toLocaleString('en-US')}. Draw it again, or upload a smaller image.`;
      setRefusal(message);
      showError(message, 10000);
      return;
    }
    await run(
      'Signing...',
      () => templateVerificationService.signPrepared(record.id, { ...signature, signedByUid: uid }, uid),
      `Verification ${record.id} signed by the preparer.`,
      () => setSigning(false),
    );
  };

  return (
    <section className="space-y-4 border-t border-gray-100 pt-4" aria-label="Preparer">
      <h3 className="text-sm font-semibold text-gray-900">Preparer</h3>
      {refusal && (
        <p className="text-sm text-red-600 border border-red-200 bg-red-50 rounded-lg px-3 py-2" role="alert" data-testid="preparer-refusal">
          {refusal}
        </p>
      )}
      {working && <p className="text-sm text-primary-700" role="status">{working}</p>}

      <TextField
        title="Calculator used"
        hint={PREPARER_SECTION_TEXT.calculatorHint}
        stored={record.calculatorUsed}
        typed={calculator}
        onType={setCalculator}
        saveLabel="Save calculator used"
        onSave={saveCalculator}
        permissionReason={permissionReason}
        busy={busy}
      />
      <TextField
        title="Platform Validation Report"
        hint={PREPARER_SECTION_TEXT.platformReportHint}
        stored={record.platformValidationReport}
        typed={report}
        onType={setReport}
        saveLabel="Save Platform Validation Report"
        onSave={saveReport}
        permissionReason={permissionReason}
        busy={busy}
      />

      <div className="space-y-1">
        <button type="button" className={PRIMARY} onClick={() => setSigning(true)} disabled={blockers.length > 0}>
          Sign as preparer
        </button>
        {blockers.length > 0 && (
          <ul className="text-xs text-gray-600 list-disc pl-5" data-testid="sign-blockers">
            {blockers.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        )}
      </div>

      {signing && uid && (
        <RecordSignOffModal
          title={`Sign verification ${record.id} as preparer`}
          signerName={signerName}
          signerPosition={signerPosition}
          onCancel={() => setSigning(false)}
          onConfirm={sign}
          isSubmitting={busy}
        />
      )}
    </section>
  );
};
