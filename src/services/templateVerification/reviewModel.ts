/**
 * reviewModel.ts
 *
 * Phase 80I3B Task 1 (owner rulings V43, V49, V54, V91, V96): the pure model of
 * the approver's review of a prepared template verification record, the
 * approval, and the approved record's stored conclusion.
 *
 *   - `reviewSummary`: the totals shown on top of the review and the conclusion
 *     that approve WILL store (V91). The entries and confirmations are first
 *     narrowed to what approve reads (templateVerificationService.ts approve,
 *     stepEntries / itemConfirmations): for each plan step its entries
 *     s{step}_1, s{step}_2, ... and for each inventory item its confirmations
 *     {key}_1, {key}_2, ..., each chain stopping at the first missing n. Then
 *     conclusionOf (the function approve calls) runs on them, so a conclusion
 *     that is not null is exactly what approve would store from the same data.
 *   - `approveBlockers`: why Approve is disabled, one sentence per reason, in
 *     the order of approve's refusals (V43: the approver entered no hand value;
 *     every formula has a confirmation, by any holder of approve (2026-11-27:
 *     the approver no longer has to hold the latest one); V49: the approver is
 *     not the preparer). App fix 42 (owner, 2026-12-16): a conclusion that is
 *     NOT all agree is now a blocker too (V54 no longer lets it be approved).
 *   - `approvedSignatureRoom`: the largest drawing the record can take, measured
 *     exactly as approve measures it (refuseOverSize of { ...record, status
 *     'approved', approvedSignature, conclusionJson, updatedAt, updatedBy }); the
 *     pattern of preparedSignatureRoom (preparerModel.ts).
 *   - `storedConclusion`: the conclusion of an APPROVED record, read only from
 *     record.conclusionJson (V96: the approved view shows what was stored, never
 *     a recomputed one).
 *
 * Pure: no Firebase, no React, no clock, no Math.random. The service module is
 * never imported here.
 */

import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from './documentSize';
import { APPROVE_PERMISSION } from './cpConfirmationModel';
import { compareHandValue, conclusionOf } from './verificationRecord';
import type { CalculationInventory } from './calculationInventory';
import type { SamplePlan } from './samplePlan';
import type {
  CpConfirmation,
  HandEntry,
  TemplateVerification,
  VerificationConclusion,
  VerificationSignature,
} from '../../types/templateVerification';

/** Every sentence approveBlockers and storedConclusion write (docs/PHASE_80I3B_RESULT.md section 5). */
export const REVIEW_TEXT = {
  notSignedIn: 'You are not signed in.',
  noPermission: `You do not hold the permission '${APPROVE_PERMISSION}'.`,
  notPrepared: 'Only a record the preparer has signed can be approved.',
  /** approve :1323 (confirmedPlanOf); never true of a prepared record the service wrote. */
  noPlan: 'This record has no confirmed hand-calculation sample.',
  positionBlank: 'Your Position is blank in User Management. Ask an admin to fill it in, then approve.',
  notLoaded: 'The hand values or the formula confirmations are not loaded yet.',
  /** approve :1324-1325; never true of a prepared record the service wrote. */
  noPreparer: 'This record has no signature of its preparer.',
  isPreparer: 'You signed this record as its preparer; the approver is someone else.',
  enteredByApprover: (steps: readonly number[]): string =>
    `You entered hand values in this record (steps ${steps.join(', ')}); the approver enters none.`,
  unconfirmed: (n: number): string => `${n} formula(s) not confirmed against the CP yet.`,
  tooLarge: 'This verification record is too large to hold the approval.',
  noCpCode: 'The CP code is not saved yet (Formula confirmation against the CP).',
  busy: 'Wait for the current work to finish.',
  /** App fix 42 (owner, 2026-12-16). */
  notAllAgree:
    'The conclusion is NOT all agree, so this record cannot be approved. Send it back to draft and correct the hand value, ' +
    'or fix the template and verify its new version.',
  noStoredConclusion: 'This record holds no stored conclusion.',
  storedConclusionUnreadable: (message: string): string => `The stored conclusion cannot be read: ${message}`,
  storedConclusionInvalid: 'The stored conclusion is not a verification conclusion.',
} as const;

const messageOf = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** The chain approve reads for one step: n = 1, 2, ... while each exists (stepEntries). */
function stepChain(entries: readonly HandEntry[], stepNo: number): HandEntry[] {
  const chain: HandEntry[] = [];
  for (let n = 1; ; n += 1) {
    const entry = entries.find((candidate) => candidate.stepNo === stepNo && candidate.n === n);
    if (entry === undefined) return chain;
    chain.push(entry);
  }
}

/** The chain approve reads for one item: n = 1, 2, ... while each exists (itemConfirmations). */
function itemChain(confirmations: readonly CpConfirmation[], itemKey: string): CpConfirmation[] {
  const chain: CpConfirmation[] = [];
  for (let n = 1; ; n += 1) {
    const confirmation = confirmations.find((candidate) => candidate.itemKey === itemKey && candidate.n === n);
    if (confirmation === undefined) return chain;
    chain.push(confirmation);
  }
}

const stepsByNo = (plan: SamplePlan) => [...plan.steps].sort((a, b) => a.stepNo - b.stepNo);

/** The entries approve reads, chain by chain, in step order. */
function entriesAsRead(plan: SamplePlan, entries: readonly HandEntry[]): HandEntry[][] {
  return plan.steps.map((step) => stepChain(entries, step.stepNo));
}

/** The confirmations approve reads, chain by chain, in inventory order. */
function confirmationsAsRead(inventory: CalculationInventory, confirmations: readonly CpConfirmation[]): CpConfirmation[][] {
  return inventory.items.map((item) => itemChain(confirmations, item.key));
}

export interface ReviewSummary {
  stepsTotal: number;
  /** Plan steps that have a hand value. */
  stepsEntered: number;
  /** Steps whose latest hand value does not agree with the app value, ascending. */
  stepsDisagree: number[];
  itemsTotal: number;
  /** Inventory items that have a confirmation. */
  itemsConfirmed: number;
  /** Item keys whose latest confirmation does not conform, in inventory order. */
  itemsNotConforming: string[];
  /** What approve would store; null when it cannot be worked out (see problem). */
  conclusion: VerificationConclusion | null;
  problem: string | null;
}

/**
 * The review's totals and the conclusion approve would store (V91). Never
 * throws: a conclusion that cannot be worked out is null, with conclusionOf's
 * sentence (or notLoaded when the confirmations are not loaded).
 */
export function reviewSummary(
  plan: SamplePlan,
  entries: readonly HandEntry[],
  confirmations: readonly CpConfirmation[] | null,
  inventory: CalculationInventory,
): ReviewSummary {
  const entryChains = entriesAsRead(plan, entries);
  const latestOf = new Map<number, HandEntry>();
  plan.steps.forEach((step, i) => {
    const chain = entryChains[i];
    if (chain.length > 0) latestOf.set(step.stepNo, chain[chain.length - 1]);
  });

  let problem: string | null = null;
  const stepsDisagree: number[] = [];
  try {
    for (const step of stepsByNo(plan)) {
      const latest = latestOf.get(step.stepNo);
      if (latest !== undefined && !compareHandValue(latest.valueText, step.appValue).agree) stepsDisagree.push(step.stepNo);
    }
  } catch (e) {
    problem = messageOf(e);
    stepsDisagree.length = 0;
  }

  const confirmationChains = confirmations === null ? null : confirmationsAsRead(inventory, confirmations);
  const itemsConfirmed = confirmationChains === null ? 0 : confirmationChains.filter((chain) => chain.length > 0).length;
  const itemsNotConforming =
    confirmationChains === null
      ? []
      : inventory.items
          .filter((_, i) => {
            const chain = confirmationChains[i];
            return chain.length > 0 && !chain[chain.length - 1].conforms;
          })
          .map((item) => item.key);

  let conclusion: VerificationConclusion | null = null;
  if (confirmationChains === null) {
    problem = REVIEW_TEXT.notLoaded;
  } else if (problem === null) {
    try {
      conclusion = conclusionOf(plan, entryChains.flat(), confirmationChains.flat(), inventory);
    } catch (e) {
      problem = messageOf(e);
    }
  }

  return {
    stepsTotal: plan.steps.length,
    stepsEntered: latestOf.size,
    stepsDisagree,
    itemsTotal: inventory.items.length,
    itemsConfirmed,
    itemsNotConforming,
    conclusion,
    problem,
  };
}

export interface ApproveBlockerArgs {
  record: TemplateVerification;
  /** The record's plan; null when it has none. */
  plan: SamplePlan | null;
  /** Every hand value of the record (getEntries); null while not loaded. */
  entries: HandEntry[] | null;
  /** Every formula confirmation of the record (getConfirmations); null while not loaded. */
  confirmations: CpConfirmation[] | null;
  inventory: CalculationInventory;
  uid: string;
  canApprove: boolean;
  signerPosition: string;
  /** approvedSignatureRoom of the record (0 = nothing fits). */
  room: number;
  busy: boolean;
}

/**
 * Every reason Approve is disabled, in the order of approve's refusals
 * (templateVerificationService.ts approve), the CP code last (V117, 80J2), so
 * that an empty list means they pass. Steps that disagree and formulas that do not conform are not reasons
 * (V54).
 */
export function approveBlockers(args: ApproveBlockerArgs): string[] {
  const { record, plan, entries, confirmations, inventory, uid, canApprove, signerPosition, room, busy } = args;
  const reasons: string[] = [];
  if (!uid) reasons.push(REVIEW_TEXT.notSignedIn);
  if (!canApprove) reasons.push(REVIEW_TEXT.noPermission);
  if (record.status !== 'prepared') reasons.push(REVIEW_TEXT.notPrepared);
  const planOk = plan !== null && record.setsLockedAt !== null && record.planJson !== null && record.sampleConfirmedAt !== null;
  if (!planOk) reasons.push(REVIEW_TEXT.noPlan);
  if (signerPosition.trim() === '') reasons.push(REVIEW_TEXT.positionBlank);
  if (entries === null || confirmations === null) reasons.push(REVIEW_TEXT.notLoaded);

  const preparer = record.preparedSignature?.signedByUid ?? null;
  if (preparer === null) reasons.push(REVIEW_TEXT.noPreparer);
  else if (uid && uid === preparer) reasons.push(REVIEW_TEXT.isPreparer);

  let others = false;
  if (entries !== null && plan !== null && uid) {
    const steps = [
      ...new Set(
        entriesAsRead(plan, entries)
          .flat()
          .filter((entry) => entry.enteredBy === uid)
          .map((entry) => entry.stepNo),
      ),
    ].sort((a, b) => a - b);
    if (steps.length > 0) {
      reasons.push(REVIEW_TEXT.enteredByApprover(steps));
      others = true;
    }
  }
  if (confirmations !== null) {
    const chains = confirmationsAsRead(inventory, confirmations);
    const unconfirmed = chains.filter((chain) => chain.length === 0).length;
    if (unconfirmed > 0) {
      reasons.push(REVIEW_TEXT.unconfirmed(unconfirmed));
      others = true;
    }
  }
  // conclusionOf's sentence, when none of the above already says why.
  if (!others && plan !== null && entries !== null && confirmations !== null) {
    const { problem, conclusion } = reviewSummary(plan, entries, confirmations, inventory);
    if (problem !== null) reasons.push(problem);
    // App fix 42 (owner, 2026-12-16): NOT all agree blocks Approve (it no longer only shows in the conclusion).
    else if (conclusion !== null && !conclusion.allAgree) reasons.push(REVIEW_TEXT.notAllAgree);
  }
  if (room <= 0) reasons.push(REVIEW_TEXT.tooLarge);
  if ((record.cpCode ?? '').trim() === '') reasons.push(REVIEW_TEXT.noCpCode);
  if (busy) reasons.push(REVIEW_TEXT.busy);
  return reasons;
}

/** The approver's signature without its drawing, as the modal gives it (name, date, Position). */
export type ApprovedSignatureParts = Omit<VerificationSignature, 'signatureData' | 'signedByUid'>;

// approve measures with updatedAt = now. Any Date of the years 0-9999 is the same 24 characters of JSON,
// so a fixed one measures the same (preparerModel.ts MEASURED_UPDATED_AT, the same value).
const MEASURED_UPDATED_AT = new Date('2026-01-01T00:00:00.000Z');

/**
 * The largest signatureData length, in characters, whose approved record stays
 * at or under MAX_DOSSIER_DOCUMENT_BYTES: the record measured with
 * documentBytes as approve measures it, with the signature as checkedSignature
 * stores it (signatureData '', the parts, signedByUid uid) and the
 * conclusionJson approve would write. 0 when even an empty drawing does not fit.
 */
export function approvedSignatureRoom(
  record: TemplateVerification,
  uid: string,
  parts: ApprovedSignatureParts,
  conclusionJson: string,
): number {
  const { signerName, signedDate, signerPosition } = parts;
  const signed: VerificationSignature = {
    signatureData: '',
    signerName,
    signedDate,
    ...(signerPosition !== undefined ? { signerPosition } : {}),
    signedByUid: uid,
  };
  const bytes = documentBytes({
    ...record,
    status: 'approved',
    approvedSignature: signed,
    conclusionJson,
    updatedAt: MEASURED_UPDATED_AT,
    updatedBy: uid,
  });
  return Math.max(0, MAX_DOSSIER_DOCUMENT_BYTES - bytes);
}

const isCount = (value: unknown): boolean => typeof value === 'number' && Number.isInteger(value) && value >= 0;

/** True when the value has the five fields of a VerificationConclusion, of the right kinds. */
function isConclusion(value: unknown): value is VerificationConclusion {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return (
    isCount(v.stepsTotal) &&
    Array.isArray(v.stepsDisagree) &&
    v.stepsDisagree.every((n) => typeof n === 'number' && Number.isInteger(n)) &&
    isCount(v.itemsTotal) &&
    Array.isArray(v.itemsNotConforming) &&
    v.itemsNotConforming.every((key) => typeof key === 'string') &&
    typeof v.allAgree === 'boolean'
  );
}

/** V96: the conclusion stored at approval, read from record.conclusionJson only; never recomputed. */
export function storedConclusion(record: TemplateVerification): { conclusion: VerificationConclusion | null; problem: string | null } {
  if (record.conclusionJson === null) return { conclusion: null, problem: REVIEW_TEXT.noStoredConclusion };
  let parsed: unknown;
  try {
    parsed = JSON.parse(record.conclusionJson);
  } catch (e) {
    return { conclusion: null, problem: REVIEW_TEXT.storedConclusionUnreadable(messageOf(e)) };
  }
  if (!isConclusion(parsed)) return { conclusion: null, problem: REVIEW_TEXT.storedConclusionInvalid };
  return { conclusion: parsed, problem: null };
}
