/**
 * TemplateVerificationHandEntry.tsx
 *
 * Phase 80I2 (owner rulings V70-V74; V7 step by step, V11 a value is kept for
 * good, V52 blind entry, V57-V59 calculator photos): the hand values of a
 * verification draft whose test data is locked and whose sample is confirmed.
 * TemplateVerificationPage.tsx shows this section only for such a draft.
 *
 * One step at a time (V7): the card shows the formula, the functions it calls
 * and the values it uses; the user types the hand value, pastes (or chooses) the
 * calculator photo and submits. Only then is the app's value shown, with
 * whether they agree. A submitted value is never changed; a correction adds a
 * new value with its reason (V11, V74).
 *
 * BLIND (V52): this file reads planJson in ONE place, `planOf`, inside the
 * `model` memo. The parsed plan is used only through the handEntryModel helpers
 * (laterStepReads, nextStepNo, stepCard, stepResults, resultTotals) and
 * `plan.steps.length`. So the only app values rendered are those stepResults
 * returns, which are of steps that have a hand value, and those a step card
 * shows as its own inputs (the app values of EARLIER steps, which are already
 * entered). laterStepReads proves no card shows a later step's value; if it is
 * not empty, no card is shown at all. Every value is shown by shownValue (12
 * significant digits, V73); the comparison uses the stored full value.
 *
 * Firestore and Storage only through templateVerificationService and
 * verificationPhotoUrl.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MAX_VERIFICATION_TEXT_LENGTH, templateVerificationService } from '../services/templateVerificationService';
import { verificationPhotoUrl } from '../services/templateVerificationPhoto';
import { buildCalculationInventory, type CalculationInventory } from '../services/templateVerification/calculationInventory';
import {
  laterStepReads,
  nextStepNo,
  resultTotals,
  stepCard,
  stepResults,
  type LaterStepRead,
  type StepCard,
  type StepResult,
} from '../services/templateVerification/handEntryModel';
import { HAND_NUMBER_PATTERN, handValueTextIssue, type HandComparison } from '../services/templateVerification/verificationRecord';
import { evidenceIssue } from '../services/templateVerification/verificationEvidence';
import type { SamplePlan } from '../services/templateVerification/samplePlan';
import { useToast } from '../hooks/useToast';
import type { RecorderTemplate } from '../types';
import type { HandEntry, TemplateVerification, VerificationEvidence } from '../types/templateVerification';

const BUTTON = 'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-40';
const PRIMARY = `${BUTTON} bg-primary-600 text-white hover:bg-primary-700`;
const SECONDARY = `${BUTTON} border border-gray-200 text-gray-700 hover:bg-gray-50`;
const LINK = 'text-xs text-primary-700 underline disabled:opacity-40';

const PREPARE = 'templateVerification.prepare';

/** The sentences this section writes (docs/PHASE_80I2_RESULT.md section 5). */
export const HAND_TEXT = {
  noPermission: `You do not hold the permission '${PREPARE}'.`,
  notANumber:
    'Not a number the app can compare: digits, one decimal point, an optional exponent such as 1.5E-3; no commas or spaces.',
  photoRequired: 'A calculator photo is required for a number step.',
  kept: 'A submitted value is kept for good; a later correction is added next to it, with its reason.',
  digits: 'Values are shown to 12 significant digits.',
  pasteHere: 'Click here and press Ctrl+V to paste the calculator screen capture',
  noImage:
    'The clipboard holds no image. Copy a screen capture of the calculator (Windows + Shift + S), then paste it here.',
  chooseFile: 'Or choose a file',
  reasonRequired: 'A reason for the correction is required.',
  loading: 'Loading hand values...',
} as const;

function when(date: Date): string {
  return date.toLocaleString();
}

const messageOf = (e: any): string => e?.message ?? String(e);

/** A sentence from a lower-case clause of the model ("the calculator photo is ..."). */
function sentence(clause: string): string {
  return `${clause.charAt(0).toUpperCase()}${clause.slice(1)}.`;
}

/** BLIND (V52): the ONLY reader of planJson in this file (see the header). */
function planOf(planJson: string): SamplePlan {
  return JSON.parse(planJson) as SamplePlan;
}

/** Why a typed hand value (with its photo) cannot be submitted yet, or null (3e). */
function valueReason(text: string, numeric: boolean, photo: Blob | null): string | null {
  const issue = handValueTextIssue(text);
  if (issue !== null) return `The value cannot be stored: ${issue}.`;
  if (numeric && (!HAND_NUMBER_PATTERN.test(text) || !Number.isFinite(Number(text)))) return HAND_TEXT.notANumber;
  if (numeric && photo === null) return HAND_TEXT.photoRequired;
  if (photo !== null) {
    const photoIssue = evidenceIssue(photo);
    if (photoIssue !== null) return sentence(photoIssue);
  }
  return null;
}

/** Why a correction's reason cannot be stored, or null (3i). */
function reasonReason(reason: string): string | null {
  const length = reason.trim().length;
  if (length === 0) return HAND_TEXT.reasonRequired;
  if (length > MAX_VERIFICATION_TEXT_LENGTH) {
    return `The reason is ${length} characters, over the ${MAX_VERIFICATION_TEXT_LENGTH} allowed.`;
  }
  return null;
}

function resultText(comparison: HandComparison): string {
  if (comparison.agree) return 'Agrees';
  const parts = [comparison.reason ?? 'the values differ'];
  if (comparison.relativeDifference !== null) parts.push(`relative difference ${comparison.relativeDifference.toExponential(2)}`);
  return `Does not agree (${parts.join('; ')})`;
}

/** What a result row shows of its step: from stepCard (1d), the step being entered. */
interface RowInfo {
  setId: string;
  direction: string;
  row: string;
  label: string;
  numeric: boolean;
}

type Model =
  | { ok: true; plan: SamplePlan; inventory: CalculationInventory; later: LaterStepRead[] }
  | { ok: false; message: string };

interface Derived {
  results: StepResult[];
  rows: Map<number, RowInfo>;
  entered: number;
  total: number;
  disagree: number[];
  next: number | null;
  card: StepCard | null;
}

interface CorrectionState {
  stepNo: number;
  value: string;
  reason: string;
  photo: Blob | null;
}

export const HandEntrySection: React.FC<{
  record: TemplateVerification;
  /** The record's snapshot. */
  template: RecorderTemplate;
  canPrepare: boolean;
  uid: string;
  userName: (id: string | null) => string;
  /** 80I2B: told the loaded hand values (null while not loaded) whenever they change; the preparer section reads them. */
  onEntriesChange?: (entries: HandEntry[] | null) => void;
}> = ({ record, template, canPrepare, uid, userName, onEntriesChange }) => {
  const { success, error: showError } = useToast();
  const [entries, setEntries] = useState<HandEntry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [working, setWorking] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [valueText, setValueText] = useState('');
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [lastStep, setLastStep] = useState<number | null>(null);
  const [correction, setCorrection] = useState<CorrectionState | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const loadEntries = useCallback(async () => {
    try {
      const loaded = await templateVerificationService.getEntries(record.id);
      if (!alive.current) return;
      setEntries(loaded);
      setLoadError(null);
    } catch (e: any) {
      if (!alive.current) return;
      setEntries(null);
      setLoadError(messageOf(e));
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [record.id]);

  useEffect(() => {
    setLoading(true);
    loadEntries();
  }, [loadEntries]);

  useEffect(() => {
    onEntriesChange?.(entries);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries]);

  const model = useMemo((): Model => {
    if (record.planJson === null) return { ok: false, message: 'This record has no confirmed plan.' };
    try {
      const plan = planOf(record.planJson);
      return { ok: true, plan, inventory: buildCalculationInventory(template), later: laterStepReads(plan) };
    } catch (e: any) {
      return { ok: false, message: messageOf(e) };
    }
  }, [record.planJson, template]);

  const derived = useMemo((): Derived | { error: string } | null => {
    if (entries === null || !model.ok) return null;
    try {
      const { plan, inventory } = model;
      const results = stepResults(plan, entries);
      const totals = resultTotals(results, plan);
      const rows = new Map<number, RowInfo>();
      for (const result of results) {
        try {
          const c = stepCard(template, inventory, plan, result.stepNo, entries);
          rows.set(result.stepNo, { setId: c.setId, direction: c.direction, row: c.row, label: c.label, numeric: c.numeric });
        } catch {
          // An earlier step without a value (not possible through the service): the row shows dashes.
        }
      }
      const next = nextStepNo(plan, entries);
      const card = next !== null && model.later.length === 0 ? stepCard(template, inventory, plan, next, entries) : null;
      return { results, rows, entered: totals.entered, total: totals.total, disagree: totals.disagree, next, card };
    } catch (e: any) {
      return { error: messageOf(e) };
    }
  }, [entries, model, template]);

  const busy = working !== null;

  /** Runs one submission; the inputs are cleared only on success (80I1 RESULT section 9: never drop the user's input). */
  const submitWith = async (stepNo: number, action: () => Promise<unknown>, done: string, onSuccess: () => void) => {
    setWorking(`Saving step ${stepNo}...`);
    setRefusal(null);
    try {
      await action();
      if (!alive.current) return;
      success(done);
      onSuccess();
      setLastStep(stepNo);
    } catch (e: any) {
      if (!alive.current) return;
      const message = messageOf(e);
      setRefusal(message);
      showError(message, 10000);
    }
    await loadEntries();
    if (alive.current) setWorking(null);
  };

  const submitCard = (card: StepCard) => {
    const text = valueText;
    const file = photo;
    submitWith(
      card.stepNo,
      () => templateVerificationService.submitEntry(record.id, card.stepNo, text, uid, file ?? null),
      `Step ${card.stepNo} saved.`,
      () => {
        setValueText('');
        setPhoto(null);
      },
    );
  };

  const submitFix = (fix: CorrectionState) => {
    submitWith(
      fix.stepNo,
      () => templateVerificationService.submitCorrection(record.id, fix.stepNo, fix.value, fix.reason, uid, fix.photo ?? null),
      `Correction of step ${fix.stepNo} saved.`,
      () => setCorrection(null),
    );
  };

  const viewPhoto = async (evidence: VerificationEvidence) => {
    setRefusal(null);
    try {
      const url = await verificationPhotoUrl(evidence);
      window.open(url, '_blank', 'noopener');
    } catch (e: any) {
      if (alive.current) setRefusal(messageOf(e));
    }
  };

  const reload = () => {
    setLoading(true);
    loadEntries();
  };

  const ok = derived !== null && !('error' in derived) ? derived : null;
  const lastResult = ok && lastStep !== null ? ok.results.find((r) => r.stepNo === lastStep) ?? null : null;

  return (
    <section className="space-y-3 border-t border-gray-100 pt-4" aria-label="Hand values">
      <h3 className="text-sm font-semibold text-gray-900">Hand values</h3>

      {loading && entries === null && loadError === null && <p className="text-sm text-gray-400">{HAND_TEXT.loading}</p>}
      {loadError !== null && (
        <div className="flex items-center gap-3 flex-wrap text-sm text-red-600" role="alert" data-testid="hand-entry-error">
          <span>{loadError}</span>
          <button type="button" className={SECONDARY} onClick={reload} disabled={busy}>
            Reload
          </button>
        </div>
      )}
      {!model.ok && <p className="text-sm text-red-600" data-testid="hand-entry-model-error">{model.message}</p>}
      {derived !== null && 'error' in derived && (
        <p className="text-sm text-red-600" data-testid="hand-entry-model-error">{derived.error}</p>
      )}
      {refusal !== null && (
        <p className="text-sm text-red-600 border border-red-200 bg-red-50 rounded-lg px-3 py-2" role="alert" data-testid="hand-entry-refusal">
          {refusal}
        </p>
      )}
      {working !== null && <p className="text-sm text-primary-700" role="status">{working}</p>}

      {ok && model.ok && (
        <>
          <p className="text-sm text-gray-700" data-testid="hand-entry-progress">
            {ok.entered} of {ok.total} steps have a hand value; {ok.disagree.length} do not agree.
          </p>

          {lastResult && (
            <p
              className={`text-sm ${lastResult.comparison.agree ? 'text-emerald-700' : 'text-red-700'}`}
              data-testid="hand-entry-last-result"
            >
              Step {lastResult.stepNo}: your value {lastResult.latest.valueText}; app value {lastResult.appShown};{' '}
              {resultText(lastResult.comparison)}
            </p>
          )}

          {model.later.length > 0 ? (
            <div className="space-y-1" data-testid="hand-entry-not-blind">
              {model.later.map((item) => (
                <p key={`${item.stepNo}-${item.laterStepNo}-${item.name}`} className="text-sm text-red-600">
                  This plan cannot be entered blind: step {item.stepNo} shows the value of step {item.laterStepNo}.
                </p>
              ))}
            </div>
          ) : ok.next === null ? (
            <p className="text-sm text-emerald-700">All {ok.total} steps have a hand value.</p>
          ) : !canPrepare ? (
            <p className="text-sm text-gray-600">{HAND_TEXT.noPermission}</p>
          ) : (
            ok.card && (
              <StepCardView
                card={ok.card}
                total={ok.total}
                valueText={valueText}
                onValue={setValueText}
                photo={photo}
                onPhoto={setPhoto}
                busy={busy}
                onSubmit={() => submitCard(ok.card!)}
              />
            )
          )}

          <ResultsTable
            results={ok.results}
            rows={ok.rows}
            userName={userName}
            canPrepare={canPrepare}
            busy={busy}
            correction={correction}
            onCorrection={setCorrection}
            onSubmitCorrection={submitFix}
            onViewPhoto={viewPhoto}
          />
        </>
      )}
    </section>
  );
};

/** The calculator photo: paste (Ctrl+V) into a focusable area, or choose a file (V72). */
const PhotoBox: React.FC<{
  name: string;
  photo: Blob | null;
  onPhoto: (file: Blob | null) => void;
  busy: boolean;
}> = ({ name, photo, onPhoto, busy }) => {
  const [message, setMessage] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  // A preview only where the browser can make one (jsdom cannot); revoked when replaced or unmounted.
  useEffect(() => {
    if (photo === null || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => {
      if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
    };
  }, [photo]);

  const attach = (file: Blob) => {
    setMessage(null);
    onPhoto(file);
  };

  const onPaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    if (busy) return;
    event.preventDefault();
    const items = Array.from(event.clipboardData?.items ?? []);
    const item = items.find((candidate) => candidate.kind === 'file' && candidate.type.startsWith('image/'));
    const file = item ? item.getAsFile() : null;
    if (file === null) {
      setMessage(HAND_TEXT.noImage);
      return;
    }
    attach(file);
  };

  const issue = photo === null ? null : evidenceIssue(photo);

  return (
    <div className="space-y-2" aria-label={name} role="group">
      <div
        tabIndex={0}
        role="button"
        aria-label={`${name}: ${HAND_TEXT.pasteHere}`}
        onPaste={onPaste}
        className="rounded-lg border-2 border-dashed border-gray-300 px-3 py-4 text-sm text-gray-600 text-center cursor-text focus:outline-none focus:border-primary-500 focus:bg-primary-50"
      >
        {HAND_TEXT.pasteHere}
      </div>
      <label className="text-xs text-gray-600 flex items-center gap-2">
        {HAND_TEXT.chooseFile}
        <input
          type="file"
          accept="image/png,image/jpeg"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) attach(file);
            event.target.value = '';
          }}
        />
      </label>
      {message !== null && <p className="text-xs text-red-600">{message}</p>}
      {photo !== null && (
        <div className="flex items-center gap-3 flex-wrap text-xs text-gray-700" data-testid="attached-photo">
          <span>
            Photo attached: {photo.type || '(no type)'}, {photo.size} bytes
          </span>
          <button type="button" className={SECONDARY} onClick={() => onPhoto(null)} disabled={busy}>
            Remove photo
          </button>
        </div>
      )}
      {issue !== null && <p className="text-xs text-red-600">{sentence(issue)}</p>}
      {preview !== null && <img src={preview} alt="The attached calculator photo" className="max-h-48 border border-gray-200 rounded" />}
    </div>
  );
};

const StepCardView: React.FC<{
  card: StepCard;
  total: number;
  valueText: string;
  onValue: (text: string) => void;
  photo: Blob | null;
  onPhoto: (file: Blob | null) => void;
  busy: boolean;
  onSubmit: () => void;
}> = ({ card, total, valueText, onValue, photo, onPhoto, busy, onSubmit }) => {
  const reason = valueReason(valueText, card.numeric, photo);
  return (
    <div className="rounded-lg border border-primary-200 bg-primary-50/30 p-3 space-y-3" data-testid="step-card">
      <h4 className="text-sm font-semibold text-gray-900">
        Step {card.stepNo} of {total}
      </h4>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
        <dt className="text-gray-500">Set</dt>
        <dd>{card.setId}</dd>
        <dt className="text-gray-500">Direction</dt>
        <dd>{card.direction}</dd>
        <dt className="text-gray-500">Row</dt>
        <dd>{card.row}</dd>
        <dt className="text-gray-500">Formula name</dt>
        <dd>{card.label}</dd>
      </dl>
      <pre className="text-xs font-mono bg-white border border-gray-200 rounded p-2 whitespace-pre-wrap" data-testid="step-formula">
        {card.readable}
      </pre>

      {card.functions.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-semibold text-gray-700">Functions called</p>
          {card.functions.map((fn) => (
            <div key={fn.name} className="text-xs">
              <p className="font-mono">
                {fn.name}({fn.params.join(', ')})
              </p>
              <pre className="font-mono bg-white border border-gray-200 rounded p-2 whitespace-pre-wrap">{fn.body}</pre>
            </div>
          ))}
        </div>
      )}

      {card.inputs.length > 0 && (
        <table className="text-xs w-full" aria-label={`Inputs of step ${card.stepNo}`}>
          <thead>
            <tr className="text-left text-gray-500">
              <th className="pr-3 font-medium">Value</th>
              <th className="pr-3 font-medium">Name</th>
              <th className="pr-3 font-medium">From</th>
              <th className="font-medium">Shown value</th>
            </tr>
          </thead>
          <tbody>
            {card.inputs.map((input, i) => (
              <tr key={`${input.name}-${i}`} className="border-t border-gray-100" data-testid="step-input">
                <td className="pr-3">{input.label ?? input.name}</td>
                <td className="pr-3 font-mono">{input.name}</td>
                <td className="pr-3">{input.fromApp ? 'app value' : 'test data'}</td>
                <td className="font-mono">{input.shown}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {card.aggregates.map((aggregate, i) => (
        <div key={`${aggregate.functionName}-${aggregate.column}-${i}`} className="text-xs space-y-0.5" data-testid="step-aggregate">
          <p>
            <span className="font-mono">{aggregate.functionName}</span> of {aggregate.label} (
            <span className="font-mono">{aggregate.column}</span>)
          </p>
          <p className="font-mono">Values: {aggregate.shown.join(', ')}</p>
          <p className="text-gray-500">Work out the result yourself.</p>
        </div>
      ))}

      <p className="text-xs text-gray-500">{HAND_TEXT.digits}</p>

      <div className="space-y-2">
        <label className="text-sm text-gray-700 flex items-center gap-2 flex-wrap">
          Your hand value
          <input
            type="text"
            aria-label={`Hand value for step ${card.stepNo}`}
            className="input text-sm font-mono w-64"
            value={valueText}
            onChange={(event) => onValue(event.target.value)}
            disabled={busy}
            spellCheck={false}
            autoComplete="off"
          />
        </label>
        <PhotoBox name={`Calculator photo for step ${card.stepNo}`} photo={photo} onPhoto={onPhoto} busy={busy} />
        <p className="text-xs text-gray-500">{HAND_TEXT.kept}</p>
        <span className="inline-flex items-center gap-2 flex-wrap">
          <button type="button" className={PRIMARY} onClick={onSubmit} disabled={busy || reason !== null}>
            Submit
          </button>
          {reason !== null && (
            <span className="text-xs text-gray-500" data-testid="submit-reason">
              {reason}
            </span>
          )}
        </span>
      </div>
    </div>
  );
};

const ResultsTable: React.FC<{
  results: StepResult[];
  rows: Map<number, RowInfo>;
  userName: (id: string | null) => string;
  canPrepare: boolean;
  busy: boolean;
  correction: CorrectionState | null;
  onCorrection: (state: CorrectionState | null) => void;
  onSubmitCorrection: (state: CorrectionState) => void;
  onViewPhoto: (evidence: VerificationEvidence) => void;
}> = ({ results, rows, userName, canPrepare, busy, correction, onCorrection, onSubmitCorrection, onViewPhoto }) => {
  if (results.length === 0) return null;
  const columns = canPrepare ? 12 : 11;
  const photoCell = (entry: HandEntry) =>
    entry.evidence === null ? (
      <span className="text-gray-400">No photo</span>
    ) : (
      <button type="button" className={LINK} onClick={() => onViewPhoto(entry.evidence!)} disabled={busy}>
        View photo
      </button>
    );
  return (
    <div className="overflow-x-auto">
      <table className="text-xs w-full" aria-label="Hand-value results">
        <thead>
          <tr className="text-left text-gray-500">
            <th className="pr-3 font-medium">Step</th>
            <th className="pr-3 font-medium">Set</th>
            <th className="pr-3 font-medium">Direction</th>
            <th className="pr-3 font-medium">Row</th>
            <th className="pr-3 font-medium">Formula name</th>
            <th className="pr-3 font-medium">Hand value</th>
            <th className="pr-3 font-medium">App value</th>
            <th className="pr-3 font-medium">Result</th>
            <th className="pr-3 font-medium">Photo</th>
            <th className="pr-3 font-medium">Entered by</th>
            <th className="pr-3 font-medium">When</th>
            {canPrepare && <th className="font-medium" aria-label="Actions" />}
          </tr>
        </thead>
        <tbody>
          {results.map((result) => {
            const info = rows.get(result.stepNo);
            const { latest } = result;
            const earlier = result.chain.slice(0, -1);
            const open = correction !== null && correction.stepNo === result.stepNo ? correction : null;
            return (
              <React.Fragment key={result.stepNo}>
                <tr className="border-t border-gray-100 align-top" data-testid="result-row">
                  <td className="pr-3">{result.stepNo}</td>
                  <td className="pr-3">{info?.setId ?? '—'}</td>
                  <td className="pr-3">{info?.direction ?? '—'}</td>
                  <td className="pr-3">{info?.row ?? '—'}</td>
                  <td className="pr-3">{info?.label ?? '—'}</td>
                  <td className="pr-3 font-mono">{latest.valueText}</td>
                  <td className="pr-3 font-mono">{result.appShown}</td>
                  <td className={`pr-3 ${result.comparison.agree ? 'text-emerald-700' : 'text-red-700'}`}>
                    {resultText(result.comparison)}
                  </td>
                  <td className="pr-3">{photoCell(latest)}</td>
                  <td className="pr-3">{userName(latest.enteredBy)}</td>
                  <td className="pr-3">{when(latest.enteredAt)}</td>
                  {canPrepare && (
                    <td>
                      <button
                        type="button"
                        className={SECONDARY}
                        disabled={busy || open !== null}
                        onClick={() => onCorrection({ stepNo: result.stepNo, value: '', reason: '', photo: null })}
                      >
                        Correct
                      </button>
                    </td>
                  )}
                </tr>
                {earlier.map((entry, i) => {
                  const by = result.chain[i + 1];
                  return (
                    <tr key={entry.id} className="text-gray-500" data-testid="chain-row">
                      <td />
                      <td colSpan={columns - 1} className="pb-1">
                        <span>
                          Earlier value {entry.valueText} ({entry.id}), replaced by {by.id} on {when(by.enteredAt)} by{' '}
                          {userName(by.enteredBy)}: {by.reason ?? ''}
                        </span>{' '}
                        {photoCell(entry)}
                      </td>
                    </tr>
                  );
                })}
                {open !== null && canPrepare && (
                  <tr>
                    <td colSpan={columns}>
                      <CorrectionForm
                        state={open}
                        numeric={info?.numeric ?? true}
                        busy={busy}
                        onChange={onCorrection}
                        onSubmit={onSubmitCorrection}
                      />
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

/** V74: a new value for a step that has one, with its reason; a number step needs a new photo (V59). */
const CorrectionForm: React.FC<{
  state: CorrectionState;
  numeric: boolean;
  busy: boolean;
  onChange: (state: CorrectionState | null) => void;
  onSubmit: (state: CorrectionState) => void;
}> = ({ state, numeric, busy, onChange, onSubmit }) => {
  const reason = valueReason(state.value, numeric, state.photo) ?? reasonReason(state.reason);
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-3 my-2 space-y-2" data-testid="correction-form">
      <p className="text-sm font-semibold text-gray-900">Correction of step {state.stepNo}</p>
      <label className="text-sm text-gray-700 flex items-center gap-2 flex-wrap">
        New value
        <input
          type="text"
          aria-label={`New value for step ${state.stepNo}`}
          className="input text-sm font-mono w-64"
          value={state.value}
          onChange={(event) => onChange({ ...state, value: event.target.value })}
          disabled={busy}
          spellCheck={false}
          autoComplete="off"
        />
      </label>
      <label className="text-sm text-gray-700 flex items-start gap-2 flex-wrap">
        Reason
        <textarea
          aria-label={`Reason for the correction of step ${state.stepNo}`}
          className="input text-sm w-full max-w-xl"
          rows={2}
          value={state.reason}
          onChange={(event) => onChange({ ...state, reason: event.target.value })}
          disabled={busy}
        />
      </label>
      <PhotoBox
        name={`Calculator photo for the correction of step ${state.stepNo}`}
        photo={state.photo}
        onPhoto={(file) => onChange({ ...state, photo: file })}
        busy={busy}
      />
      <span className="inline-flex items-center gap-2 flex-wrap">
        <button type="button" className={PRIMARY} onClick={() => onSubmit(state)} disabled={busy || reason !== null}>
          Submit correction
        </button>
        <button type="button" className={SECONDARY} onClick={() => onChange(null)} disabled={busy}>
          Cancel
        </button>
        {reason !== null && (
          <span className="text-xs text-gray-500" data-testid="correction-reason">
            {reason}
          </span>
        )}
      </span>
    </div>
  );
};
