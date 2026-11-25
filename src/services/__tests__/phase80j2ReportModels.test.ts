/**
 * phase80j2ReportModels.test.ts
 *
 * Phase 80J2 Task 7b (owner rulings V116, V117): approveBlockers gives
 * REVIEW_TEXT.noCpCode for a record without a saved CP code (after tooLarge,
 * before busy), and cpCodeBlockers gives its reasons in order. The record
 * helper is copied from phase80i3bReviewModel.test.ts (not imported).
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { DEFAULT_TEMPLATE_RANGES } from '../templateVerification/defaultRanges';
import { buildDraftContent, planFromSets } from '../templateVerification/verificationRecord';
import { buildCalculationInventory, type CalculationInventory } from '../templateVerification/calculationInventory';
import { isNumericStep } from '../templateVerification/verificationEvidence';
import { REVIEW_TEXT, approveBlockers, type ApproveBlockerArgs } from '../templateVerification/reviewModel';
import { CP_CODE_TEXT, cpCodeBlockers } from '../templateVerification/cpCodeModel';
import { CP_TEXT_MAX_LENGTH } from '../templateVerification/cpConfirmationModel';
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

// -- Copied from phase80i3bReviewModel.test.ts:40-169 ----------------------------------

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

/** The prepared record WITHOUT a cpCode field (as a fixture made before 80J2); `over` adds one. */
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
    preparedSignature: signature('prep1', 'Pat Preparer', '2026-11-21T06:00:00.000Z'),
    approvedSignature: null,
    conclusionJson: null,
    createdAt: AT,
    createdBy: 'prep1',
    updatedAt: AT,
    updatedBy: 'prep1',
    ...over,
  } as TemplateVerification;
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

function agreeingEntries(): HandEntry[] {
  return plan.steps.map((step) => entryOf(step, 1, String(step.appValue)));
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

function validArgs(over: Partial<ApproveBlockerArgs> = {}): ApproveBlockerArgs {
  return {
    record: preparedRecord({ cpCode: 'SCS-CP-01' }),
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

// -- approveBlockers ----------------------------------------------------------------------

describe('80J2 7b - approveBlockers and the CP code (V117)', () => {
  it('a saved CP code: no blockers', () => {
    expect(approveBlockers(validArgs())).toEqual([]);
  });

  it('cpCode missing (a record made before 80J2), null or blank: REVIEW_TEXT.noCpCode exactly once', () => {
    const missing = preparedRecord();
    expect('cpCode' in missing).toBe(false);
    for (const record of [missing, preparedRecord({ cpCode: null }), preparedRecord({ cpCode: '  ' }), preparedRecord({ cpCode: '' })]) {
      expect(approveBlockers(validArgs({ record }))).toEqual([REVIEW_TEXT.noCpCode]);
    }
  });

  it('noCpCode comes after tooLarge and before busy', () => {
    const reasons = approveBlockers(validArgs({ record: preparedRecord({ cpCode: null }), room: 0, busy: true }));
    expect(reasons).toEqual([REVIEW_TEXT.tooLarge, REVIEW_TEXT.noCpCode, REVIEW_TEXT.busy]);
  });

  it('after every other reason too (a draft without permission and without a CP code)', () => {
    const reasons = approveBlockers(validArgs({ record: preparedRecord({ status: 'draft', cpCode: null }), canApprove: false }));
    expect(reasons[0]).toBe(REVIEW_TEXT.noPermission);
    expect(reasons[reasons.length - 1]).toBe(REVIEW_TEXT.noCpCode);
    expect(reasons.filter((reason) => reason === REVIEW_TEXT.noCpCode)).toHaveLength(1);
  });

  it('the sentence', () => {
    expect(REVIEW_TEXT.noCpCode).toBe('The CP code is not saved yet (Formula confirmation against the CP).');
  });
});

// -- cpCodeBlockers -----------------------------------------------------------------------

describe('80J2 7b - cpCodeBlockers', () => {
  it('a new code on a draft or a prepared record: no reason', () => {
    expect(cpCodeBlockers('SCS-CP-01 Issue 3', null, 'draft')).toEqual([]);
    expect(cpCodeBlockers('SCS-CP-01 Issue 3', 'SCS-CP-01 Issue 2', 'prepared')).toEqual([]);
  });

  it('each reason alone', () => {
    expect(cpCodeBlockers('SCS-CP-01', null, 'approved')).toEqual([CP_CODE_TEXT.closed]);
    expect(cpCodeBlockers('   ', null, 'draft')).toEqual([CP_CODE_TEXT.blank]);
    expect(cpCodeBlockers('', 'SCS-CP-01', 'prepared')).toEqual([CP_CODE_TEXT.blank]);
    expect(cpCodeBlockers('X'.repeat(301), null, 'draft')).toEqual([CP_CODE_TEXT.tooLong(301)]);
    expect(cpCodeBlockers('SCS-CP-01', 'SCS-CP-01', 'draft')).toEqual([CP_CODE_TEXT.unchanged]);
  });

  it('the order: closed, blank, too long, unchanged', () => {
    expect(cpCodeBlockers('  ', null, 'approved')).toEqual([CP_CODE_TEXT.closed, CP_CODE_TEXT.blank]);
    expect(cpCodeBlockers('X'.repeat(305), null, 'approved')).toEqual([CP_CODE_TEXT.closed, CP_CODE_TEXT.tooLong(305)]);
    expect(cpCodeBlockers('SCS-CP-01', 'SCS-CP-01', 'approved')).toEqual([CP_CODE_TEXT.closed, CP_CODE_TEXT.unchanged]);
  });

  it("'  X  ' equals the saved 'X': unchanged", () => {
    expect(cpCodeBlockers('  X  ', 'X', 'draft')).toEqual([CP_CODE_TEXT.unchanged]);
  });

  it('300 characters after trimming are allowed, 301 refused', () => {
    expect(CP_TEXT_MAX_LENGTH).toBe(300);
    expect(cpCodeBlockers(` ${'X'.repeat(300)} `, null, 'draft')).toEqual([]);
    expect(cpCodeBlockers('X'.repeat(301), null, 'prepared')).toEqual([CP_CODE_TEXT.tooLong(301)]);
    expect(CP_CODE_TEXT.tooLong(301)).toBe('The CP code is 301 characters, over the 300 allowed.');
  });

  it('the line', () => {
    expect(CP_CODE_TEXT.line(null)).toBe('CP code and issue: not saved yet');
    expect(CP_CODE_TEXT.line('SCS-CP-01 Issue 3')).toBe('CP code and issue: SCS-CP-01 Issue 3');
  });
});
