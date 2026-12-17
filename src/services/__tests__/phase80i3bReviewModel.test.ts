/**
 * phase80i3bReviewModel.test.ts
 *
 * Phase 80I3B Task 1 (the gate) - reviewModel.ts: reviewSummary equals
 * conclusionOf of the same data (1f, 1g), its problem sentences (1h), every
 * reason of approveBlockers alone and none for a valid record that has a step
 * that disagrees and a formula that does not conform (1i, V54),
 * approvedSignatureRoom measured as approve measures (1j), and storedConclusion
 * (1k). The plan and the entries are built from the real Force Rev.3 fixture as
 * phase80i3CpConfirmationSection.test.tsx builds them (copied, not imported).
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { DEFAULT_TEMPLATE_RANGES } from '../templateVerification/defaultRanges';
import { buildDraftContent, conclusionOf, planFromSets } from '../templateVerification/verificationRecord';
import { buildCalculationInventory, type CalculationInventory } from '../templateVerification/calculationInventory';
import { isNumericStep } from '../templateVerification/verificationEvidence';
import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from '../templateVerification/documentSize';
import {
  REVIEW_TEXT,
  approveBlockers,
  approvedSignatureRoom,
  reviewSummary,
  storedConclusion,
  type ApproveBlockerArgs,
} from '../templateVerification/reviewModel';
import type { CoverageReport } from '../templateVerification/mockupGenerator';
import type { MockInputSet } from '../templateVerification/mockupInputSet';
import type { SamplePlan, SampleStep } from '../templateVerification/samplePlan';
import type { RecorderTemplate } from '../../types';
import type {
  CpConfirmation,
  HandEntry,
  TemplateVerification,
  VerificationEvidence,
  VerificationSignature,
} from '../../types/templateVerification';

const TID = 'published-force-template';
const RECORD_ID = `${TID}_v2`;
const AT = new Date('2026-11-20T03:00:00.000Z');
const RANGES_KEYED = { ...DEFAULT_TEMPLATE_RANGES[0].ranges, templateId: TID };

function templateAt(version: number): RecorderTemplate {
  return { ...FORCE_REV3_TEMPLATE, id: TID, name: 'Force Rev.3 (published)', status: 'active', version };
}

let content: ReturnType<typeof buildDraftContent>;
let snapshot: RecorderTemplate;
let plan: SamplePlan;
let planJson: string;
let inventory: CalculationInventory;

beforeAll(() => {
  content = buildDraftContent(templateAt(2), RANGES_KEYED);
  snapshot = JSON.parse(content.snapshotJson) as RecorderTemplate;
  const report = JSON.parse(content.generatedReportJson) as CoverageReport;
  plan = planFromSets(snapshot, JSON.parse(content.setsJson) as MockInputSet[], report);
  planJson = JSON.stringify(plan);
  inventory = buildCalculationInventory(snapshot);
}, 120000);

function signature(uid: string, name: string, at: string): VerificationSignature {
  return { signatureData: 'data:image/png;base64,AAAA', signerName: name, signedDate: new Date(at), signedByUid: uid } as VerificationSignature;
}

function preparedRecord(over: Partial<TemplateVerification> = {}): TemplateVerification {
  return {
    id: RECORD_ID,
    templateId: TID,
    templateName: 'Force Rev.3 (published)',
    version: 2,
    correctionNo: 1,
    supersedes: null,
    correctionReason: null,
    status: 'prepared',
    snapshotJson: content.snapshotJson,
    rangesJson: content.rangesJson,
    seed: content.seed,
    generatedReportJson: content.generatedReportJson,
    acceptanceCriterionJson: content.acceptanceCriterionJson,
    setsJson: content.setsJson,
    setEdits: [],
    setsLockedAt: new Date('2026-11-19T04:00:00.000Z'),
    setsLockedBy: 'prep1',
    planJson,
    sampleConfirmedAt: new Date('2026-11-19T05:00:00.000Z'),
    sampleConfirmedBy: 'prep1',
    calculatorUsed: 'Casio fx-991EX',
    platformValidationReport: 'pvr-2026-11-12.md',
    cpCode: 'SCS-CP-01',
    preparedSignature: signature('prep1', 'Pat Preparer', '2026-11-21T06:00:00.000Z'),
    approvedSignature: null,
    conclusionJson: null,
    createdAt: AT,
    createdBy: 'prep1',
    updatedAt: AT,
    updatedBy: 'prep1',
    ...over,
  };
}

function evidenceOf(entryId: string): VerificationEvidence {
  const sha256 = 'AB'.repeat(32);
  return { path: `templateVerifications/${RECORD_ID}/evidence/${entryId}/${sha256}`, fileName: `${entryId}.png`, contentType: 'image/png', bytes: 10, sha256 };
}

function entryOf(step: SampleStep, n: number, valueText: string, by = 'prep1'): HandEntry {
  return {
    id: `s${step.stepNo}_${n}`,
    stepNo: step.stepNo,
    n,
    kind: n === 1 ? 'entry' : 'correction',
    valueText,
    correctsEntryId: n === 1 ? null : `s${step.stepNo}_${n - 1}`,
    reason: n === 1 ? null : 'typing error',
    enteredBy: by,
    enteredAt: AT,
    evidence: isNumericStep(step) ? evidenceOf(`s${step.stepNo}_${n}`) : null,
  };
}

/** Every step entered with its app value (it agrees). */
function agreeingEntries(): HandEntry[] {
  return plan.steps.map((step) => entryOf(step, 1, String(step.appValue)));
}

/** A value that does not agree with the step's app value. */
function wrongValue(step: SampleStep): string {
  return typeof step.appValue === 'number' ? String(step.appValue * 2 + 1) : `${String(step.appValue)}x`;
}

function confirmationOf(itemKey: string, n: number, over: Partial<CpConfirmation> = {}): CpConfirmation {
  return {
    id: `${itemKey}_${n}`,
    itemKey,
    n,
    conforms: true,
    cpClause: 'CP 5.1',
    numberFormatJson: 'null',
    description: null,
    note: null,
    reason: n === 1 ? null : 'earlier',
    confirmedBy: 'appr1',
    confirmedAt: new Date(Date.UTC(2026, 10, 21, 8, n)),
    ...over,
  };
}

const allConfirmed = (): CpConfirmation[] => inventory.items.map((item) => confirmationOf(item.key, 1));

const numberStep = () => plan.steps.find((step) => isNumericStep(step))!;

function validArgs(over: Partial<ApproveBlockerArgs> = {}): ApproveBlockerArgs {
  return {
    record: preparedRecord(),
    plan,
    entries: agreeingEntries(),
    confirmations: allConfirmed(),
    inventory,
    uid: 'appr1',
    canApprove: true,
    signerPosition: 'Laboratory manager',
    room: 500_000,
    busy: false,
    ...over,
  };
}

describe('80I3B 1f-1h - reviewSummary', () => {
  it('1f: every step agrees, every formula conforms: the conclusion equals conclusionOf; allAgree', () => {
    const entries = agreeingEntries();
    const confirmations = allConfirmed();
    const summary = reviewSummary(plan, entries, confirmations, inventory);
    expect(summary.conclusion).toEqual(conclusionOf(plan, entries, confirmations, inventory));
    expect(summary.conclusion!.allAgree).toBe(true);
    expect(summary.problem).toBeNull();
    expect(summary.stepsTotal).toBe(plan.steps.length);
    expect(summary.stepsEntered).toBe(plan.steps.length);
    expect(summary.itemsTotal).toBe(57);
    expect(summary.itemsConfirmed).toBe(57);
    expect(summary.stepsDisagree).toEqual([]);
    expect(summary.itemsNotConforming).toEqual([]);
  });

  it('1g: a step whose latest value is wrong and an item whose latest does not conform: listed; still conclusionOf', () => {
    const step = numberStep();
    const entries = [...agreeingEntries(), entryOf(step, 2, wrongValue(step))];
    const key = inventory.items[3].key;
    const confirmations = [...allConfirmed(), confirmationOf(key, 2, { conforms: false })];
    const summary = reviewSummary(plan, entries, confirmations, inventory);
    expect(summary.stepsDisagree).toEqual([step.stepNo]);
    expect(summary.itemsNotConforming).toEqual([key]);
    expect(summary.conclusion).toEqual(conclusionOf(plan, entries, confirmations, inventory));
    expect(summary.conclusion!.allAgree).toBe(false);
    expect(summary.conclusion!.stepsDisagree).toEqual([step.stepNo]);
    expect(summary.conclusion!.itemsNotConforming).toEqual([key]);
    expect(summary.problem).toBeNull();
  });

  it('1h: a step without a hand value: no conclusion, conclusionOf\'s sentence; confirmations not loaded: notLoaded', () => {
    const missing = plan.steps[plan.steps.length - 1];
    const entries = agreeingEntries().filter((entry) => entry.stepNo !== missing.stepNo);
    const confirmations = allConfirmed();
    let sentence = '';
    try {
      conclusionOf(plan, entries, confirmations, inventory);
    } catch (e) {
      sentence = (e as Error).message;
    }
    expect(sentence).toBe(`These steps have no hand value: ${missing.stepNo}.`);
    const summary = reviewSummary(plan, entries, confirmations, inventory);
    expect(summary.conclusion).toBeNull();
    expect(summary.problem).toBe(sentence);
    expect(summary.stepsEntered).toBe(plan.steps.length - 1);

    const notLoaded = reviewSummary(plan, agreeingEntries(), null, inventory);
    expect(notLoaded.conclusion).toBeNull();
    expect(notLoaded.problem).toBe(REVIEW_TEXT.notLoaded);
    expect(notLoaded.itemsConfirmed).toBe(0);
    expect(notLoaded.itemsNotConforming).toEqual([]);
  });

  it('only the chains approve reads count: an entry s{k}_3 without s{k}_2 is not the latest', () => {
    const step = numberStep();
    const stray: HandEntry = { ...entryOf(step, 3, wrongValue(step)), correctsEntryId: `s${step.stepNo}_2` };
    const summary = reviewSummary(plan, [...agreeingEntries(), stray], allConfirmed(), inventory);
    expect(summary.stepsDisagree).toEqual([]);
    expect(summary.conclusion!.allAgree).toBe(true);
  });
});

describe('80I3B 1i - approveBlockers', () => {
  it('a valid record with a step that disagrees and a formula that does not conform: NOT all agree blocks (app fix 42)', () => {
    const step = numberStep();
    const key = inventory.items[0].key;
    const args = validArgs({
      entries: [...agreeingEntries(), entryOf(step, 2, wrongValue(step))],
      confirmations: [...allConfirmed(), confirmationOf(key, 2, { conforms: false })],
    });
    expect(approveBlockers(args)).toEqual([REVIEW_TEXT.notAllAgree]);
    expect(reviewSummary(plan, args.entries!, args.confirmations, inventory).conclusion!.allAgree).toBe(false);
  });

  it('the base case has no reason', () => {
    expect(approveBlockers(validArgs())).toEqual([]);
  });

  it.each<[string, () => Partial<ApproveBlockerArgs>, () => string]>([
    // The confirmations are by '' too, so that only the missing uid is a reason.
    ['not signed in', () => ({ uid: '', confirmations: allConfirmed().map((c) => ({ ...c, confirmedBy: '' })) }), () => REVIEW_TEXT.notSignedIn],
    ['no permission', () => ({ canApprove: false }), () => REVIEW_TEXT.noPermission],
    ['not prepared', () => ({ record: preparedRecord({ status: 'draft' }) }), () => REVIEW_TEXT.notPrepared],
    ['a blank Position', () => ({ signerPosition: '   ' }), () => REVIEW_TEXT.positionBlank],
    ['the entries not loaded', () => ({ entries: null }), () => REVIEW_TEXT.notLoaded],
    ['the confirmations not loaded', () => ({ confirmations: null }), () => REVIEW_TEXT.notLoaded],
    [
      'the approver is the preparer',
      () => ({ record: preparedRecord({ preparedSignature: signature('appr1', 'Alex Approver', '2026-11-21T06:00:00.000Z') }) }),
      () => REVIEW_TEXT.isPreparer,
    ],
    [
      'entries by the approver',
      () => {
        const [first, second] = plan.steps;
        const entries = agreeingEntries().map((entry) =>
          entry.stepNo === first.stepNo || entry.stepNo === second.stepNo ? { ...entry, enteredBy: 'appr1' } : entry,
        );
        return { entries: [...entries, { ...entryOf(first, 2, String(first.appValue)), enteredBy: 'appr1' }] };
      },
      () => REVIEW_TEXT.enteredByApprover([plan.steps[0].stepNo, plan.steps[1].stepNo]),
    ],
    ['one formula unconfirmed', () => ({ confirmations: allConfirmed().slice(1) }), () => REVIEW_TEXT.unconfirmed(1)],
    [
      'a step without a hand value (conclusionOf)',
      () => ({ entries: agreeingEntries().filter((entry) => entry.stepNo !== plan.steps[2].stepNo) }),
      () => `These steps have no hand value: ${plan.steps[2].stepNo}.`,
    ],
    ['no room', () => ({ room: 0 }), () => REVIEW_TEXT.tooLarge],
    ['busy', () => ({ busy: true }), () => REVIEW_TEXT.busy],
  ])('%s: that reason alone', (_name, over, reason) => {
    expect(approveBlockers(validArgs(over()))).toEqual([reason()]);
  });

  it('latest confirmations by someone else (the preparer included) block nothing (2026-11-27)', () => {
    const byOthers = validArgs({
      confirmations: [
        ...allConfirmed(),
        confirmationOf(inventory.items[0].key, 2, { confirmedBy: 'other' }),
        confirmationOf(inventory.items[1].key, 2, { confirmedBy: 'prep1' }),
      ],
    });
    expect(approveBlockers(byOthers)).toEqual([]);
    const allByPreparer = validArgs({ confirmations: allConfirmed().map((c) => ({ ...c, confirmedBy: 'prep1' })) });
    expect(approveBlockers(allByPreparer)).toEqual([]);
  });

  it('the reasons come in approve\'s order', () => {
    const reasons = approveBlockers(
      validArgs({
        uid: 'prep1',
        canApprove: false,
        signerPosition: '',
        room: 0,
        busy: true,
        confirmations: allConfirmed().slice(1),
      }),
    );
    expect(reasons).toEqual([
      REVIEW_TEXT.noPermission,
      REVIEW_TEXT.positionBlank,
      REVIEW_TEXT.isPreparer,
      REVIEW_TEXT.enteredByApprover(plan.steps.map((step) => step.stepNo)),
      REVIEW_TEXT.unconfirmed(1),
      REVIEW_TEXT.tooLarge,
      REVIEW_TEXT.busy,
    ]);
  });

  it('a record without a confirmed plan or without a preparer signature (approve :1323, :1324-1325)', () => {
    expect(approveBlockers(validArgs({ record: preparedRecord({ sampleConfirmedAt: null }) }))).toEqual([REVIEW_TEXT.noPlan]);
    expect(approveBlockers(validArgs({ plan: null }))).toEqual([REVIEW_TEXT.noPlan]);
    expect(approveBlockers(validArgs({ record: preparedRecord({ preparedSignature: null }) }))).toEqual([REVIEW_TEXT.noPreparer]);
  });
});

describe('80I3B 1j - approvedSignatureRoom', () => {
  const parts = { signerName: 'Alex Approver', signedDate: new Date('2026-11-23T02:00:00.000Z'), signerPosition: 'Laboratory manager' };

  it('the limit minus the record as approve stores it, with an empty drawing', () => {
    const record = preparedRecord();
    const conclusionJson = JSON.stringify(conclusionOf(plan, agreeingEntries(), allConfirmed(), inventory));
    const stored = {
      ...record,
      status: 'approved',
      approvedSignature: { signatureData: '', ...parts, signedByUid: 'appr1' },
      conclusionJson,
      updatedAt: new Date('2030-05-05T05:05:05.555Z'),
      updatedBy: 'appr1',
    };
    const room = approvedSignatureRoom(record, 'appr1', parts, conclusionJson);
    expect(room).toBe(MAX_DOSSIER_DOCUMENT_BYTES - documentBytes(stored));
    expect(room).toBeGreaterThan(0);
  });

  it('0 for a record padded to the limit', () => {
    const record = preparedRecord({ setsJson: 'x'.repeat(MAX_DOSSIER_DOCUMENT_BYTES) });
    expect(approvedSignatureRoom(record, 'appr1', parts, '{}')).toBe(0);
  });
});

describe('80I3B 1k - storedConclusion', () => {
  it('valid JSON: the object', () => {
    const conclusion = { stepsTotal: 103, stepsDisagree: [4], itemsTotal: 57, itemsNotConforming: ['X'], allAgree: false };
    expect(storedConclusion(preparedRecord({ status: 'approved', conclusionJson: JSON.stringify(conclusion) }))).toEqual({
      conclusion,
      problem: null,
    });
  });

  it('null, not a conclusion, not JSON: a problem', () => {
    expect(storedConclusion(preparedRecord({ conclusionJson: null }))).toEqual({ conclusion: null, problem: REVIEW_TEXT.noStoredConclusion });
    expect(storedConclusion(preparedRecord({ conclusionJson: '{"a":1}' }))).toEqual({
      conclusion: null,
      problem: REVIEW_TEXT.storedConclusionInvalid,
    });
    const notJson = storedConclusion(preparedRecord({ conclusionJson: 'not json' }));
    expect(notJson.conclusion).toBeNull();
    expect(notJson.problem).toMatch(/^The stored conclusion cannot be read: /);
  });
});
