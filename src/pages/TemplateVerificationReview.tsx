/**
 * TemplateVerificationReview.tsx
 *
 * Phase 80I3B Task 2a (owner rulings V91, V94, V96, V97): the review of a
 * template verification record the preparer has signed, the approval with the
 * approver's signature, and the approved record's view.
 *
 *   - ReviewSection (V91, V96): on top the conclusion - for a prepared record
 *     the one approve WILL store (reviewSummary, the same function approve
 *     calls on the same data); for an approved record ONLY the stored one
 *     (storedConclusion of record.conclusionJson, never recomputed) - then the
 *     calculator used and the Platform Validation Report; then each step of the
 *     plan: what it is, the formula, the functions it calls, the values put in,
 *     the hand value(s) with corrections and reasons, the app value, whether
 *     they agree, and the calculator photo. Read only: no form, no input; the
 *     only buttons are "View photo" and "Reload hand values". The preparer and
 *     the dates are the page's "Prepared by:" / "Approved by:" lines
 *     (SignedRecord), never written here.
 *   - ApproveSection (V43, V49, V54): only for a prepared record. Approve is
 *     disabled while approveBlockers gives a reason, every reason written under
 *     it; the signature is drawn in RecordSignOffModal and measured against
 *     approvedSignatureRoom before the service is called. The owner does not
 *     approve in this phase (V93, V94).
 *   - ReturnToDraftSection (app fix 42, owner 2026-12-16; replaces V97's "no
 *     return to preparer"): a prepared record goes back to draft with a reason,
 *     so a wrong hand value can be corrected; ReturnsToDraftHistory lists them.
 *
 * BLIND (V52): this file is rendered only for a prepared or approved record,
 * whose every step has been entered by the preparer, so it may show app values;
 * TemplateVerificationPage.tsx never renders it for a draft.
 *
 * Firestore and Storage only through templateVerificationService and
 * verificationPhotoUrl.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { templateVerificationService } from '../services/templateVerificationService';
import { verificationPhotoUrl } from '../services/templateVerificationPhoto';
import { buildCalculationInventory, type CalculationInventory } from '../services/templateVerification/calculationInventory';
import { stepCard, stepResults, type StepCard, type StepResult } from '../services/templateVerification/handEntryModel';
import {
  REVIEW_TEXT,
  approveBlockers,
  approvedSignatureRoom,
  reviewSummary,
  storedConclusion,
} from '../services/templateVerification/reviewModel';
import type { HandComparison } from '../services/templateVerification/verificationRecord';
import type { SamplePlan } from '../services/templateVerification/samplePlan';
import { RecordSignOffModal } from '../modules/recorder/components/RecordSignOffModal';
import { useToast } from '../hooks/useToast';
import type { DigitalSignature, RecorderTemplate } from '../types';
import type {
  CpConfirmation,
  HandEntry,
  TemplateVerification,
  VerificationConclusion,
  VerificationEvidence,
} from '../types/templateVerification';

const BUTTON = 'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-40';
const PRIMARY = `${BUTTON} bg-primary-600 text-white hover:bg-primary-700`;
const SECONDARY = `${BUTTON} border border-gray-200 text-gray-700 hover:bg-gray-50`;
const LINK = 'text-xs text-primary-700 underline disabled:opacity-40';

/** The sentences this file writes besides REVIEW_TEXT's (docs/PHASE_80I3B_RESULT.md section 5). */
export const REVIEW_SECTION_TEXT = {
  reviewHeading: 'Review of the verification',
  approvalHeading: 'Approval',
  loading: 'Loading hand values...',
  loadFailed: (message: string): string => `The hand values could not be loaded: ${message}`,
  noPlan: 'This record has no hand-calculation plan.',
  stepsLine: (total: number, disagree: readonly number[]): string =>
    `${total} steps, ${disagree.length} do not agree${disagree.length > 0 ? `: steps ${disagree.join(', ')}` : ''}`,
  itemsLine: (confirmed: number, total: number, labels: readonly string[]): string =>
    `${confirmed} / ${total} formulas confirmed against the CP, ${labels.length} not per CP${labels.length > 0 ? `: ${labels.join(', ')}` : ''}`,
  storedItemsLine: (total: number, labels: readonly string[]): string =>
    `${total} formulas confirmed against the CP, ${labels.length} not per CP${labels.length > 0 ? `: ${labels.join(', ')}` : ''}`,
  willStore: 'Conclusion that will be stored',
  stored: 'Stored conclusion',
  allAgree: 'all steps agree and every formula conforms to the CP',
  notAllAgree: 'NOT all agree',
  calculatorUsed: (text: string | null): string => `Calculator used: ${text ?? '—'}`,
  platformReport: (text: string | null): string => `Platform Validation Report: ${text ?? '—'}`,
  noHandValue: (stepNo: number): string => `Step ${stepNo} has no hand value.`,
  approved: (id: string): string => `Verification ${id} approved.`,
  approving: 'Approving...',
  modalTitle: (id: string): string => `Approve verification ${id}`,
  tooLargeSignature: (length: number, room: number): string =>
    `The signature is ${length.toLocaleString('en-US')} characters, but this verification record ` +
    `can hold at most ${room.toLocaleString('en-US')}. Draw it again, or upload a smaller image.`,
} as const;

/** The page's date format (TemplateVerificationPage.tsx `when`), duplicated here. */
function when(date: Date): string {
  return date.toLocaleString();
}

const messageOf = (e: any): string => e?.message ?? String(e);

/** TemplateVerificationHandEntry.tsx resultText, copied: the agree / disagree words. */
function resultText(comparison: HandComparison): string {
  if (comparison.agree) return 'Agrees';
  const parts = [comparison.reason ?? 'the values differ'];
  if (comparison.relativeDifference !== null) parts.push(`relative difference ${comparison.relativeDifference.toExponential(2)}`);
  return `Does not agree (${parts.join('; ')})`;
}

/** The record's plan; null when it has none or it cannot be read. */
function planOf(record: TemplateVerification): SamplePlan | null {
  if (record.planJson === null) return null;
  try {
    return JSON.parse(record.planJson) as SamplePlan;
  } catch {
    return null;
  }
}

const labelsOf = (inventory: CalculationInventory, keys: readonly string[]): string[] =>
  keys.map((key) => inventory.items.find((item) => item.key === key)?.label ?? key);

/** The conclusion line: all agree, or NOT all agree in red. */
const ConclusionLine: React.FC<{ title: string; conclusion: VerificationConclusion }> = ({ title, conclusion }) => (
  <p className={`text-sm font-semibold ${conclusion.allAgree ? 'text-emerald-700' : 'text-red-700'}`} data-testid="review-conclusion">
    {title}: {conclusion.allAgree ? REVIEW_SECTION_TEXT.allAgree : REVIEW_SECTION_TEXT.notAllAgree}
  </p>
);

/** One step: its card (what it is and what it is calculated from) and its result (hand and app values). */
const ReviewStep: React.FC<{
  stepNo: number;
  total: number;
  card: StepCard | string;
  result: StepResult | string;
  userName: (uid: string | null) => string;
  onViewPhoto: (evidence: VerificationEvidence) => void;
}> = ({ stepNo, total, card, result, userName, onViewPhoto }) => {
  const photoCell = (entry: HandEntry) =>
    entry.evidence === null ? (
      <span className="text-gray-400">No photo</span>
    ) : (
      <button type="button" className={LINK} onClick={() => onViewPhoto(entry.evidence!)}>
        View photo
      </button>
    );
  return (
    <li className="rounded-lg border border-gray-200 p-3 space-y-3" data-testid="review-step">
      <h4 className="text-sm font-semibold text-gray-900">
        Step {stepNo} of {total}
      </h4>
      {typeof card === 'string' ? (
        <p className="text-sm text-red-600">{card}</p>
      ) : (
        <>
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
          <pre className="text-xs font-mono bg-gray-50 border border-gray-200 rounded p-2 whitespace-pre-wrap" data-testid="review-formula">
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
                  <pre className="font-mono bg-gray-50 border border-gray-200 rounded p-2 whitespace-pre-wrap">{fn.body}</pre>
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
                  <tr key={`${input.name}-${i}`} className="border-t border-gray-100" data-testid="review-input">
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
            <div key={`${aggregate.functionName}-${aggregate.column}-${i}`} className="text-xs space-y-0.5" data-testid="review-aggregate">
              <p>
                <span className="font-mono">{aggregate.functionName}</span> of {aggregate.label} (
                <span className="font-mono">{aggregate.column}</span>)
              </p>
              <p className="font-mono">Values: {aggregate.shown.join(', ')}</p>
            </div>
          ))}
        </>
      )}
      {typeof result === 'string' ? (
        <p className="text-sm text-red-600">{result}</p>
      ) : (
        <div className="space-y-1" data-testid="review-result">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
            <dt className="text-gray-500">Hand value</dt>
            <dd className="font-mono" data-testid="review-hand-value">
              {result.latest.valueText}
            </dd>
            <dt className="text-gray-500">App value</dt>
            <dd className="font-mono" data-testid="review-app-value">
              {result.appShown}
            </dd>
            <dt className="text-gray-500">Result</dt>
            <dd className={result.comparison.agree ? 'text-emerald-700' : 'text-red-700'} data-testid="review-result-text">
              {resultText(result.comparison)}
            </dd>
            <dt className="text-gray-500">Photo</dt>
            <dd>{photoCell(result.latest)}</dd>
            <dt className="text-gray-500">Entered by</dt>
            <dd>
              {userName(result.latest.enteredBy)}, {when(result.latest.enteredAt)}
            </dd>
          </dl>
          {result.chain.slice(0, -1).map((entry, i) => {
            const by = result.chain[i + 1];
            return (
              <p key={entry.id} className="text-xs text-gray-500" data-testid="review-chain">
                <span>
                  Earlier value {entry.valueText} ({entry.id}), replaced by {by.id} on {when(by.enteredAt)} by {userName(by.enteredBy)}:{' '}
                  {by.reason ?? ''}
                </span>{' '}
                {photoCell(entry)}
              </p>
            );
          })}
        </div>
      )}
    </li>
  );
};

export const ReviewSection: React.FC<{
  record: TemplateVerification;
  /** The page's snapshot (parsed from record.snapshotJson). */
  template: RecorderTemplate;
  userName: (uid: string | null) => string;
  /** The confirmations the CP section loaded; null while not loaded (the prepared summary only). */
  confirmations: CpConfirmation[] | null;
  onEntriesLoaded?: (entries: HandEntry[] | null) => void;
}> = ({ record, template, userName, confirmations, onEntriesLoaded }) => {
  // As the service's inventoryOf: the inventory of the record's snapshot.
  const inventory = useMemo(() => buildCalculationInventory(template), [template]);
  const plan = useMemo(() => planOf(record), [record]);
  const [entries, setEntries] = useState<HandEntry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const notify = useRef(onEntriesLoaded);
  notify.current = onEntriesLoaded;
  const alive = useRef(true);
  // Set true on every mount: React StrictMode (dev) runs mount -> cleanup -> mount,
  // and a ref left false here dropped the loaded hand values ("Loading hand values..." forever).
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const recordId = record.id;
  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await templateVerificationService.getEntries(recordId);
      if (!alive.current) return;
      setEntries(list);
      notify.current?.(list);
    } catch (e: any) {
      if (!alive.current) return;
      setEntries(null);
      setLoadError(messageOf(e));
      notify.current?.(null);
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [recordId]);

  useEffect(() => {
    load();
  }, [load]);

  const viewPhoto = async (evidence: VerificationEvidence) => {
    setPhotoError(null);
    try {
      const url = await verificationPhotoUrl(evidence);
      window.open(url, '_blank', 'noopener');
    } catch (e: any) {
      if (alive.current) setPhotoError(messageOf(e));
    }
  };

  const approved = record.status === 'approved';
  // V96: an approved record shows ONLY what was stored.
  const stored = useMemo(() => (approved ? storedConclusion(record) : null), [approved, record]);
  const summary = useMemo(
    () => (!approved && plan !== null && entries !== null ? reviewSummary(plan, entries, confirmations, inventory) : null),
    [approved, plan, entries, confirmations, inventory],
  );

  const steps = useMemo(() => {
    if (plan === null || entries === null) return [];
    let results: Map<number, StepResult> | string;
    try {
      results = new Map(stepResults(plan, entries).map((result) => [result.stepNo, result]));
    } catch (e) {
      results = messageOf(e);
    }
    return [...plan.steps]
      .sort((a, b) => a.stepNo - b.stepNo)
      .map((step) => {
        let card: StepCard | string;
        try {
          card = stepCard(template, inventory, plan, step.stepNo, entries);
        } catch (e) {
          card = messageOf(e);
        }
        const result: StepResult | string =
          typeof results === 'string' ? results : results.get(step.stepNo) ?? REVIEW_SECTION_TEXT.noHandValue(step.stepNo);
        return { stepNo: step.stepNo, card, result };
      });
  }, [plan, entries, template, inventory]);

  return (
    <section className="space-y-3 border-t border-gray-100 pt-4" aria-label={REVIEW_SECTION_TEXT.reviewHeading}>
      <h3 className="text-sm font-semibold text-gray-900">{REVIEW_SECTION_TEXT.reviewHeading}</h3>

      <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-1" data-testid="review-summary">
        {approved && stored !== null && (
          <>
            {stored.conclusion !== null ? (
              <>
                <ConclusionLine title={REVIEW_SECTION_TEXT.stored} conclusion={stored.conclusion} />
                <p className="text-sm text-gray-700">
                  {REVIEW_SECTION_TEXT.stepsLine(stored.conclusion.stepsTotal, stored.conclusion.stepsDisagree)}
                </p>
                <p className="text-sm text-gray-700">
                  {REVIEW_SECTION_TEXT.storedItemsLine(
                    stored.conclusion.itemsTotal,
                    labelsOf(inventory, stored.conclusion.itemsNotConforming),
                  )}
                </p>
              </>
            ) : (
              <p className="text-sm text-red-600">{stored.problem}</p>
            )}
          </>
        )}
        {!approved && plan === null && <p className="text-sm text-red-600">{REVIEW_SECTION_TEXT.noPlan}</p>}
        {!approved && summary !== null && (
          <>
            <p className="text-sm text-gray-700">{REVIEW_SECTION_TEXT.stepsLine(summary.stepsTotal, summary.stepsDisagree)}</p>
            <p className="text-sm text-gray-700">
              {REVIEW_SECTION_TEXT.itemsLine(summary.itemsConfirmed, summary.itemsTotal, labelsOf(inventory, summary.itemsNotConforming))}
            </p>
            {summary.conclusion !== null ? (
              <ConclusionLine title={REVIEW_SECTION_TEXT.willStore} conclusion={summary.conclusion} />
            ) : (
              <p className="text-sm text-red-600">{summary.problem}</p>
            )}
          </>
        )}
        <p className="text-sm text-gray-700">{REVIEW_SECTION_TEXT.calculatorUsed(record.calculatorUsed)}</p>
        <p className="text-sm text-gray-700">{REVIEW_SECTION_TEXT.platformReport(record.platformValidationReport)}</p>
      </div>

      {loadError !== null && (
        <div className="space-y-2" data-testid="review-load-error">
          <p className="text-sm text-red-600">{REVIEW_SECTION_TEXT.loadFailed(loadError)}</p>
          <button type="button" className={SECONDARY} onClick={() => load()} disabled={loading}>
            Reload hand values
          </button>
        </div>
      )}
      {entries === null && loading && <p className="text-sm text-gray-500">{REVIEW_SECTION_TEXT.loading}</p>}
      {photoError !== null && (
        <p className="text-sm text-red-600" data-testid="review-photo-error">
          {photoError}
        </p>
      )}

      {plan === null && approved && <p className="text-sm text-red-600">{REVIEW_SECTION_TEXT.noPlan}</p>}
      {steps.length > 0 && plan !== null && (
        <ol className="space-y-2">
          {steps.map(({ stepNo, card, result }) => (
            <ReviewStep
              key={stepNo}
              stepNo={stepNo}
              total={plan.steps.length}
              card={card}
              result={result}
              userName={userName}
              onViewPhoto={viewPhoto}
            />
          ))}
        </ol>
      )}
    </section>
  );
};

/** App fix 42: send a prepared record back to draft with a reason (holders of prepare or approve). */
export const ReturnToDraftSection: React.FC<{
  record: TemplateVerification;
  allowed: boolean;
  uid: string;
  onChanged: () => Promise<void>;
}> = ({ record, allowed, uid, onChanged }) => {
  const { success, error: showError } = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [working, setWorking] = useState(false);
  if (!allowed || record.status !== 'prepared') return null;

  const send = async () => {
    if (!uid || working || reason.trim() === '') return;
    if (!window.confirm('Send this record back to draft? The preparer\'s signature is removed; the hand values and formula confirmations stay.')) return;
    setWorking(true);
    try {
      await templateVerificationService.returnToDraft(record.id, reason, uid);
      success(`${record.id} is a draft again. Correct the hand value, then the preparer signs again.`);
      setOpen(false);
      setReason('');
    } catch (e: any) {
      showError(messageOf(e), 10000);
    }
    try {
      await onChanged();
    } finally {
      setWorking(false);
    }
  };

  return (
    <section className="space-y-2 border-t border-gray-100 pt-4" aria-label="Return to draft">
      <h3 className="text-sm font-semibold text-gray-900">Return to draft</h3>
      <p className="text-xs text-gray-600">
        Use this when a hand value is wrong (for example the conclusion is NOT all agree because of a typing or calculator error).
        The record becomes a draft, the preparer's signature is removed, and the hand value can be corrected.
      </p>
      {!open ? (
        <button type="button" className={SECONDARY} onClick={() => setOpen(true)} disabled={working}>
          Return to draft…
        </button>
      ) : (
        <div className="space-y-2">
          <label className="block text-xs font-medium text-gray-700">
            Reason (required)
            <textarea
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              data-testid="return-to-draft-reason"
            />
          </label>
          <div className="flex gap-2">
            <button type="button" className={PRIMARY} onClick={send} disabled={working || reason.trim() === ''}>
              Send back to draft
            </button>
            <button type="button" className={SECONDARY} onClick={() => setOpen(false)} disabled={working}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

/** App fix 42: every return to draft of the record, oldest first. */
export const ReturnsToDraftHistory: React.FC<{ record: TemplateVerification; userName: (uid: string) => string }> = ({
  record,
  userName,
}) => {
  const returns = record.returnsToDraft ?? [];
  if (returns.length === 0) return null;
  return (
    <div className="text-xs text-gray-600 space-y-1" data-testid="returns-to-draft">
      <p className="font-semibold text-gray-700">Sent back to draft ({returns.length})</p>
      <ul className="list-disc pl-5">
        {returns.map((r, i) => (
          <li key={`${r.at}-${i}`}>
            {new Date(r.at).toLocaleString()} by {userName(r.byUid) || r.byUid}: {r.reason}
          </li>
        ))}
      </ul>
    </div>
  );
};

export const ApproveSection: React.FC<{
  record: TemplateVerification;
  /** The page's snapshot (parsed from record.snapshotJson). */
  template: RecorderTemplate;
  /** The hand values the review section loaded; null while not loaded. */
  entries: HandEntry[] | null;
  /** The confirmations the CP section loaded; null while not loaded. */
  confirmations: CpConfirmation[] | null;
  canApprove: boolean;
  uid: string;
  signerName: string;
  signerPosition: string;
  onChanged: () => Promise<void>;
}> = ({ record, template, entries, confirmations, canApprove, uid, signerName, signerPosition, onChanged }) => {
  const { success, error: showError } = useToast();
  const inventory = useMemo(() => buildCalculationInventory(template), [template]);
  const plan = useMemo(() => planOf(record), [record]);
  const [working, setWorking] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);

  /** JSON of the conclusion approve would store from the loaded data; null when it cannot be worked out. */
  const conclusionJson = useMemo(() => {
    if (plan === null || entries === null) return null;
    const { conclusion } = reviewSummary(plan, entries, confirmations, inventory);
    return conclusion === null ? null : JSON.stringify(conclusion);
  }, [plan, entries, confirmations, inventory]);

  // Without a conclusion another reason already blocks; the record is then measured with 'null' in its place.
  const room = useMemo(
    () =>
      approvedSignatureRoom(
        record,
        uid,
        { signerName, ...(signerPosition ? { signerPosition } : {}), signedDate: new Date() },
        conclusionJson ?? 'null',
      ),
    [record, uid, signerName, signerPosition, conclusionJson],
  );
  const blockers = approveBlockers({
    record,
    plan,
    entries,
    confirmations,
    inventory,
    uid,
    canApprove,
    signerPosition,
    room,
    busy: working,
  });

  const approve = async (signature: DigitalSignature) => {
    if (!uid || working) return;
    // Measured again with the signature as it will be stored (the date is the signing moment).
    const { signatureData, ...parts } = signature;
    const signatureRoom = approvedSignatureRoom(record, uid, parts, conclusionJson ?? 'null');
    if (signatureData.length > signatureRoom) {
      const message = REVIEW_SECTION_TEXT.tooLargeSignature(signatureData.length, signatureRoom);
      setRefusal(message);
      showError(message, 10000);
      return;
    }
    setWorking(true);
    setRefusal(null);
    try {
      await templateVerificationService.approve(record.id, { ...signature, signedByUid: uid }, uid);
      setSigning(false);
      success(REVIEW_SECTION_TEXT.approved(record.id));
    } catch (e: any) {
      const message = messageOf(e);
      setSigning(false);
      setRefusal(message);
      showError(message, 10000);
    }
    try {
      await onChanged();
    } finally {
      setWorking(false);
    }
  };

  return (
    <section className="space-y-3 border-t border-gray-100 pt-4" aria-label={REVIEW_SECTION_TEXT.approvalHeading}>
      <h3 className="text-sm font-semibold text-gray-900">{REVIEW_SECTION_TEXT.approvalHeading}</h3>
      {!canApprove ? (
        <p className="text-sm text-gray-600">{REVIEW_TEXT.noPermission}</p>
      ) : (
        <>
          {refusal && (
            <p className="text-sm text-red-600 border border-red-200 bg-red-50 rounded-lg px-3 py-2" data-testid="approve-refusal">
              {refusal}
            </p>
          )}
          {working && <p className="text-sm text-primary-700">{REVIEW_SECTION_TEXT.approving}</p>}
          <div className="space-y-1">
            <button type="button" className={PRIMARY} onClick={() => setSigning(true)} disabled={blockers.length > 0}>
              Approve
            </button>
            {blockers.length > 0 && (
              <ul className="text-xs text-gray-600 list-disc pl-5" data-testid="approve-blockers">
                {blockers.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            )}
          </div>
          {signing && uid && (
            <RecordSignOffModal
              title={REVIEW_SECTION_TEXT.modalTitle(record.id)}
              signerName={signerName}
              signerPosition={signerPosition}
              onCancel={() => setSigning(false)}
              onConfirm={approve}
              isSubmitting={working}
            />
          )}
        </>
      )}
    </section>
  );
};
