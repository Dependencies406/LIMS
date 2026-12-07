/**
 * phase80i2bPreparerModel.test.ts
 *
 * Phase 80I2B Task 1c - the gate: the room a preparer's signature has on the
 * largest record of each fixture template is at least 100,000 characters; and
 * preparedSignatureRoom is exactly the bound signPrepared's size check applies.
 * Task 2a - signBlockers: empty when every check of signPrepared passes, and
 * exactly one sentence for each reason alone.
 *
 * The three fixtures are drafted as phase80i2HandEntryModel.test.ts drafts them.
 */

import { describe, expect, it } from 'vitest';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';
import { DEFAULT_TEMPLATE_RANGES } from '../templateVerification/defaultRanges';
import { buildDraftContent, planFromSets, verificationIdOf } from '../templateVerification/verificationRecord';
import { isNumericStep } from '../templateVerification/verificationEvidence';
import {
  CALCULATOR_TEXT_NAME,
  PLATFORM_REPORT_TEXT_NAME,
  PREPARER_TEXT,
  missingStepsText,
  preparedSignatureRoom,
  signBlockers,
  unsavedText,
  withoutPhotoText,
  type SignBlockerArgs,
} from '../templateVerification/preparerModel';
import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from '../templateVerification/documentSize';
import type { MockInputSet } from '../templateVerification/mockupInputSet';
import type { CoverageReport } from '../templateVerification/mockupGenerator';
import type { SamplePlan } from '../templateVerification/samplePlan';
import type { RecorderTemplate } from '../../types';
import type { HandEntry, TemplateVerification, VerificationEvidence, VerificationSignature } from '../../types/templateVerification';

const FIXTURES: Array<{ name: string; template: RecorderTemplate; rangesIndex: number }> = [
  { name: 'Force ISO 7500-1 Rev.3', template: FORCE_REV3_TEMPLATE, rangesIndex: 0 },
  { name: 'Crosshead E2309 Rev.2', template: CROSSHEAD_REV2_TEMPLATE, rangesIndex: 1 },
  { name: 'Crosshead E2658', template: CROSSHEAD_SPEED_CERT_TEMPLATE, rangesIndex: 2 },
];

const AT = new Date('2026-11-20T05:00:00.000Z');
const UID = 'uid-preparer-with-a-long-id-0123456789';
/** Thai letters (3 UTF-8 bytes each): the largest a text of this many characters can be. */
const thai = (length: number): string =>
  Array.from({ length }, (_, i) => String.fromCharCode(0x0e01 + (i % 46))).join('');

interface Drafted {
  name: string;
  template: RecorderTemplate;
  content: ReturnType<typeof buildDraftContent>;
  plan: SamplePlan;
}

const drafted: Drafted[] = FIXTURES.map(({ name, template, rangesIndex }) => {
  const content = buildDraftContent(template, { ...DEFAULT_TEMPLATE_RANGES[rangesIndex].ranges, templateId: template.id });
  const snapshot = JSON.parse(content.snapshotJson) as RecorderTemplate;
  const report = JSON.parse(content.generatedReportJson) as CoverageReport;
  const sets = JSON.parse(content.setsJson) as MockInputSet[];
  return { name, template: snapshot, content, plan: planFromSets(snapshot, sets, report) };
});

/**
 * The largest draft the service can hold before the preparer signs: every field draftDocument fills
 * (service :662-687), the sets locked, the plan, 10 set edits, both texts of 300 characters, the sample
 * confirmed, a correction with a 300-character reason (Thai letters throughout).
 */
function largestDraft({ template, content, plan }: Drafted): TemplateVerification {
  return {
    id: verificationIdOf(template.id, 12, 3),
    templateId: template.id,
    templateName: template.name,
    version: 12,
    correctionNo: 3,
    supersedes: verificationIdOf(template.id, 12, 2),
    correctionReason: thai(300),
    status: 'draft',
    ...content,
    setEdits: Array.from({ length: 10 }, (_, i) => ({
      setId: `S${String(i + 1).padStart(2, '0')}`,
      path: 'directions.T.rows.0.M_U1',
      originalJson: '30.123456789',
      valueJson: '30.987654321',
      editedBy: UID,
      editedAt: AT,
    })),
    setsLockedAt: AT,
    setsLockedBy: UID,
    planJson: JSON.stringify(plan),
    sampleConfirmedAt: AT,
    sampleConfirmedBy: UID,
    calculatorUsed: thai(300),
    platformValidationReport: thai(300),
    preparedSignature: null,
    approvedSignature: null,
    conclusionJson: null,
    createdAt: AT,
    createdBy: UID,
    updatedAt: AT,
    updatedBy: UID,
  };
}

const SIGNER = { signerName: thai(60), signerPosition: thai(60), signedDate: AT };

/** What signPrepared measures (service :1286), with the signature as checkedSignature stores it. */
function signedBytes(record: TemplateVerification, signatureData: string): number {
  const signed: VerificationSignature = { signatureData, ...SIGNER, signedByUid: UID };
  return documentBytes({ ...record, status: 'prepared', preparedSignature: signed, updatedAt: new Date(), updatedBy: UID });
}

describe('80I2B 1c - the room of the preparer signature (gate: >= 100,000 characters)', () => {
  it.each(drafted.map((d) => [d.name, d] as const))('%s', (name, d) => {
    const record = largestDraft(d);
    const room = preparedSignatureRoom(record, UID, SIGNER);
    console.info(`80I2B 1c: ${name} preparer signature room ${room} characters (record ${documentBytes(record)} bytes)`);
    expect(room).toBeGreaterThanOrEqual(100_000);
    // Exactly the bound of the service's size check: a drawing of `room` characters fits, one more does not.
    const drawing = (length: number) => `data:image/png;base64,${'A'.repeat(length - 22)}`;
    expect(signedBytes(record, drawing(room))).toBeLessThanOrEqual(MAX_DOSSIER_DOCUMENT_BYTES);
    expect(signedBytes(record, drawing(room + 1))).toBeGreaterThan(MAX_DOSSIER_DOCUMENT_BYTES);
  });

  it('a Position left out is left out of the measure, and a record already too large has room 0', () => {
    const record = largestDraft(drafted[0]);
    const withPosition = preparedSignatureRoom(record, UID, SIGNER);
    const without = preparedSignatureRoom(record, UID, { signerName: SIGNER.signerName, signedDate: AT });
    expect(without - withPosition).toBe(documentBytes({ signerPosition: SIGNER.signerPosition }) - 2 + 1);
    expect(preparedSignatureRoom({ ...record, setsJson: 'x'.repeat(MAX_DOSSIER_DOCUMENT_BYTES) }, UID, SIGNER)).toBe(0);
  });
});

// -- Task 2a - signBlockers ------------------------------------------------------------------

const SHA = 'C'.repeat(64);
const evidenceOf = (recordId: string, entryId: string): VerificationEvidence => ({
  path: `templateVerifications/${recordId}/evidence/${entryId}/${SHA}`,
  fileName: `${entryId}.png`,
  contentType: 'image/png',
  bytes: 10,
  sha256: SHA,
});

function entryOf(record: TemplateVerification, plan: SamplePlan, stepNo: number, n = 1, withPhoto?: boolean): HandEntry {
  const step = plan.steps.find((s) => s.stepNo === stepNo)!;
  const id = `s${stepNo}_${n}`;
  return {
    id,
    stepNo,
    n,
    kind: n === 1 ? 'entry' : 'correction',
    valueText: '1',
    correctsEntryId: n === 1 ? null : `s${stepNo}_${n - 1}`,
    reason: n === 1 ? null : 'Typed the wrong digit.',
    enteredBy: UID,
    enteredAt: AT,
    evidence: (withPhoto ?? isNumericStep(step)) ? evidenceOf(record.id, id) : null,
  };
}

describe.each(drafted.map((d) => [d.name, d] as const))('80I2B 2a - signBlockers, %s', (_name, d) => {
  const record: TemplateVerification = { ...largestDraft(d), correctionNo: 1, supersedes: null, correctionReason: null };
  const all = d.plan.steps.map((step) => entryOf(record, d.plan, step.stepNo));
  const ready: SignBlockerArgs = {
    record,
    entries: all,
    uid: UID,
    canPrepare: true,
    signerPosition: 'Technician',
    unsavedTexts: [],
    room: 500_000,
    busy: false,
  };
  const numeric = d.plan.steps.filter((step) => isNumericStep(step)).map((step) => step.stepNo);

  it('nothing blocks: every step entered (number steps with a photo), both texts stored', () => {
    expect(signBlockers(ready)).toEqual([]);
  });

  it.each<[string, Partial<SignBlockerArgs>, string]>([
    ['no uid', { uid: '' }, PREPARER_TEXT.notSignedIn],
    ['no permission', { canPrepare: false }, PREPARER_TEXT.noPermission],
    ['a blank Position', { signerPosition: '  ' }, PREPARER_TEXT.positionBlank],
    ['entries not loaded', { entries: null }, PREPARER_TEXT.entriesNotLoaded],
    ['the calculator unsaved', { unsavedTexts: [CALCULATOR_TEXT_NAME] }, unsavedText(CALCULATOR_TEXT_NAME)],
    ['the report unsaved', { unsavedTexts: [PLATFORM_REPORT_TEXT_NAME] }, unsavedText(PLATFORM_REPORT_TEXT_NAME)],
    ['room 0', { room: 0 }, PREPARER_TEXT.tooLarge],
    ['busy', { busy: true }, PREPARER_TEXT.busy],
  ])('%s: exactly its sentence', (_label, change, sentence) => {
    expect(signBlockers({ ...ready, ...change })).toEqual([sentence]);
  });

  it.each<[string, Partial<TemplateVerification>, string]>([
    ['the calculator null', { calculatorUsed: null }, PREPARER_TEXT.calculatorNotFilled],
    ['the calculator blank', { calculatorUsed: '   ' }, PREPARER_TEXT.calculatorNotFilled],
    ['the report null', { platformValidationReport: null }, PREPARER_TEXT.platformReportNotFilled],
    ['the report blank', { platformValidationReport: ' ' }, PREPARER_TEXT.platformReportNotFilled],
    ['a correction without a reason', { correctionNo: 2, correctionReason: null }, PREPARER_TEXT.correctionWithoutReason],
    ['a correction with a blank reason', { correctionNo: 2, correctionReason: '  ' }, PREPARER_TEXT.correctionWithoutReason],
    ['a prepared record', { status: 'prepared' }, PREPARER_TEXT.notSignable],
    ['the sample not confirmed', { sampleConfirmedAt: null }, PREPARER_TEXT.notSignable],
  ])('%s: exactly its sentence', (_label, change, sentence) => {
    expect(signBlockers({ ...ready, record: { ...record, ...change } })).toEqual([sentence]);
  });

  it('a correction with a reason does not block', () => {
    expect(signBlockers({ ...ready, record: { ...record, correctionNo: 2, correctionReason: 'A formula changed.' } })).toEqual([]);
  });

  it('steps with no hand value: their count and the first of them', () => {
    const last = d.plan.steps.length;
    const without = all.filter((entry) => entry.stepNo !== 5 && entry.stepNo !== last);
    expect(signBlockers({ ...ready, entries: without })).toEqual([missingStepsText(2, 5)]);
    expect(signBlockers({ ...ready, entries: [] })).toEqual([missingStepsText(last, 1)]);
  });

  it('number steps whose LATEST value has no photo; a text step needs none', () => {
    const [first, second] = numeric;
    const entries = all.map((entry) => (entry.stepNo === first || entry.stepNo === second ? { ...entry, evidence: null } : entry));
    expect(signBlockers({ ...ready, entries })).toEqual([withoutPhotoText([first, second])]);
    // A correction without a photo after a first value with one: blocked (the latest counts).
    const corrected = [...all, entryOf(record, d.plan, first, 2, false)];
    expect(signBlockers({ ...ready, entries: corrected })).toEqual([withoutPhotoText([first])]);
    // A correction with a photo after a first value without one: not blocked.
    const fixed = [...all.map((entry) => (entry.stepNo === first ? { ...entry, evidence: null } : entry)), entryOf(record, d.plan, first, 2, true)];
    expect(signBlockers({ ...ready, entries: fixed })).toEqual([]);
    // A text step (if the plan has one) without a photo does not block.
    const textStep = d.plan.steps.find((step) => !isNumericStep(step));
    if (textStep) {
      const noPhoto = all.map((entry) => (entry.stepNo === textStep.stepNo ? { ...entry, evidence: null } : entry));
      expect(signBlockers({ ...ready, entries: noPhoto })).toEqual([]);
    }
  });

  it('the sentences never hold an app value (V52)', () => {
    const everything = signBlockers({
      record: { ...record, calculatorUsed: null, platformValidationReport: null, correctionNo: 2, correctionReason: null },
      entries: all.filter((entry) => entry.stepNo > 3).map((entry) => ({ ...entry, evidence: null })),
      uid: UID,
      canPrepare: false,
      signerPosition: '',
      unsavedTexts: [CALCULATOR_TEXT_NAME, PLATFORM_REPORT_TEXT_NAME],
      room: 0,
      busy: true,
    });
    // Every reason but "not signed in" and "not signable": 11 sentences.
    expect(everything.length).toBe(11);
    const text = everything.join(' ');
    for (const step of d.plan.steps) {
      const app = String(step.appValue);
      if (app.length >= 6) expect(text.includes(app), `step ${step.stepNo}: ${app}`).toBe(false);
    }
  });
});
