/** @vitest-environment jsdom */
/**
 * phase80i2HandEntrySection.test.tsx
 *
 * Phase 80I2 Task 5 - the hand-entry section (TemplateVerificationHandEntry.tsx),
 * rendered directly: blind entry step by step, the value and photo checks, paste
 * and file choice, submit and refusal, a text step, a correction, no permission,
 * all entered, the photo link and a failed load.
 *
 * templateVerificationService (getEntries, submitEntry, submitCorrection) and
 * templateVerificationPhoto are mocked; the mocked submits append to a test
 * store, which the mocked getEntries returns. The record is a confirmed Force
 * Rev.3 draft built from the real fixture (buildDraftContent, planFromSets).
 */

import React from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

// -- Mocks ------------------------------------------------------------------------------

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

const SVC = vi.hoisted(() => ({
  getEntries: vi.fn(),
  submitEntry: vi.fn(),
  submitCorrection: vi.fn(),
}));
// The real module's constants (MAX_VERIFICATION_TEXT_LENGTH), with the service object mocked.
vi.mock('../../services/templateVerificationService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/templateVerificationService')>()),
  templateVerificationService: SVC,
}));

const PHOTO = vi.hoisted(() => ({ verificationPhotoUrl: vi.fn() }));
vi.mock('../../services/templateVerificationPhoto', () => PHOTO);

import { HandEntrySection } from '../TemplateVerificationHandEntry';
import { useToast } from '../../hooks/useToast';
import { FORCE_REV3_TEMPLATE } from '../../services/__tests__/fixtures/forceIso7500Rev3Template';
import { DEFAULT_TEMPLATE_RANGES } from '../../services/templateVerification/defaultRanges';
import { buildDraftContent, planFromSets } from '../../services/templateVerification/verificationRecord';
import { buildCalculationInventory } from '../../services/templateVerification/calculationInventory';
import { shownValue, stepCard } from '../../services/templateVerification/handEntryModel';
import { isNumericStep } from '../../services/templateVerification/verificationEvidence';
import { MAX_VERIFICATION_TEXT_LENGTH } from '../../services/templateVerificationService';
import type { CoverageReport } from '../../services/templateVerification/mockupGenerator';
import type { MockInputSet } from '../../services/templateVerification/mockupInputSet';
import type { SamplePlan, SampleStep } from '../../services/templateVerification/samplePlan';
import type { RecorderTemplate } from '../../types';
import type { HandEntry, TemplateVerification, VerificationEvidence } from '../../types/templateVerification';

// -- The data ---------------------------------------------------------------------------

const TID = 'published-force-template';
const RECORD_ID = `${TID}_v2`;
const UID = 'prep1';
const NO_PREPARE = "You do not hold the permission 'templateVerification.prepare'.";
const NOT_A_NUMBER =
  'Not a number the app can compare: digits, one decimal point, an optional exponent such as 1.5E-3; no commas or spaces.';
const PHOTO_REQUIRED = 'A calculator photo is required for a number step.';
const NO_IMAGE = 'The clipboard holds no image. Copy a screen capture of the calculator (Windows + Shift + S), then paste it here.';
const AT = new Date('2026-11-20T03:00:00.000Z');

let content: ReturnType<typeof buildDraftContent>;
let snapshot: RecorderTemplate;
let plan: SamplePlan;
let planJson: string;

beforeAll(() => {
  const template: RecorderTemplate = { ...FORCE_REV3_TEMPLATE, id: TID, name: 'Force Rev.3 (published)', status: 'active', version: 2 };
  content = buildDraftContent(template, { ...DEFAULT_TEMPLATE_RANGES[0].ranges, templateId: TID });
  snapshot = JSON.parse(content.snapshotJson) as RecorderTemplate;
  const report = JSON.parse(content.generatedReportJson) as CoverageReport;
  plan = planFromSets(snapshot, JSON.parse(content.setsJson) as MockInputSet[], report);
  planJson = JSON.stringify(plan);
}, 120000);

function confirmedRecord(): TemplateVerification {
  return {
    id: RECORD_ID,
    templateId: TID,
    templateName: 'Force Rev.3 (published)',
    version: 2,
    correctionNo: 1,
    supersedes: null,
    correctionReason: null,
    status: 'draft',
    snapshotJson: content.snapshotJson,
    rangesJson: content.rangesJson,
    seed: content.seed,
    generatedReportJson: content.generatedReportJson,
    acceptanceCriterionJson: content.acceptanceCriterionJson,
    setsJson: content.setsJson,
    setEdits: [],
    setsLockedAt: new Date('2026-11-19T04:00:00.000Z'),
    setsLockedBy: UID,
    planJson,
    sampleConfirmedAt: new Date('2026-11-19T05:00:00.000Z'),
    sampleConfirmedBy: UID,
    calculatorUsed: null,
    platformValidationReport: null,
    preparedSignature: null,
    approvedSignature: null,
    conclusionJson: null,
    createdAt: new Date('2026-11-19T03:00:00.000Z'),
    createdBy: UID,
    updatedAt: new Date('2026-11-19T05:00:00.000Z'),
    updatedBy: UID,
  };
}

const stepOf = (stepNo: number): SampleStep => plan.steps.find((step) => step.stepNo === stepNo)!;

function evidenceOf(entryId: string): VerificationEvidence {
  const sha256 = 'AB'.repeat(32);
  return {
    path: `templateVerifications/${RECORD_ID}/evidence/${entryId}/${sha256}`,
    fileName: `${entryId}.png`,
    contentType: 'image/png',
    bytes: 10,
    sha256,
  };
}

/** A stored hand entry; valueText String(appValue) unless given; a photo for a number step. */
function entry(stepNo: number, n = 1, valueText?: string, reason: string | null = null): HandEntry {
  const id = `s${stepNo}_${n}`;
  return {
    id,
    stepNo,
    n,
    kind: n === 1 ? 'entry' : 'correction',
    valueText: valueText ?? String(stepOf(stepNo).appValue),
    correctsEntryId: n === 1 ? null : `s${stepNo}_${n - 1}`,
    reason: n === 1 ? null : reason,
    enteredBy: UID,
    enteredAt: AT,
    evidence: isNumericStep(stepOf(stepNo)) ? evidenceOf(id) : null,
  };
}

const entriesUpTo = (last: number): HandEntry[] => plan.steps.filter((s) => s.stepNo <= last).map((s) => entry(s.stepNo));

/** What the mocked service reads and the mocked submits append to. */
let store: { entries: HandEntry[] };

function Toasts() {
  const { toasts } = useToast();
  return (
    <div>
      {toasts.map((t) => (
        <p key={t.id} data-testid="toast">
          {t.message}
        </p>
      ))}
    </div>
  );
}

const userName = (id: string | null) => (id === UID ? 'Pat Preparer' : id ?? '—');

async function renderSection(canPrepare = true): Promise<HTMLElement> {
  render(
    <>
      <HandEntrySection record={confirmedRecord()} template={snapshot} canPrepare={canPrepare} uid={UID} userName={userName} />
      <Toasts />
    </>,
  );
  await waitFor(() => expect(screen.queryByText('Loading hand values...')).toBeNull());
  return screen.getByRole('region', { name: 'Hand values' });
}

const png = (bytes = 10) => new File([new Uint8Array(bytes)], 'shot.png', { type: 'image/png' });
const gif = () => new File([new Uint8Array(10)], 'shot.gif', { type: 'image/gif' });
const jpeg = () => new File([new Uint8Array(12)], 'shot.jpg', { type: 'image/jpeg' });

/** A paste event on the photo area, with clipboard items. */
function paste(area: HTMLElement, files: File[], text = false): void {
  const items = [
    ...(text ? [{ kind: 'string', type: 'text/plain', getAsFile: () => null }] : []),
    ...files.map((file) => ({ kind: 'file', type: file.type, getAsFile: () => file })),
  ];
  fireEvent.paste(area, { clipboardData: { items } });
}

const pasteArea = (scope: HTMLElement, name: string) =>
  within(scope).getByRole('button', { name: `${name}: Click here and press Ctrl+V to paste the calculator screen capture` });
const card = () => screen.getByTestId('step-card');
const valueBox = (stepNo: number) => screen.getByLabelText(`Hand value for step ${stepNo}`) as HTMLInputElement;
const submitButton = () => within(card()).getByRole('button', { name: 'Submit' }) as HTMLButtonElement;
const submitReason = () => within(card()).queryByTestId('submit-reason')?.textContent ?? null;

/** The shown app values of steps `from`..103 that must not be on the screen (8+ characters, no coincidence). */
function hiddenTexts(from: number, visibleCard: number, entered: HandEntry[]): Array<{ stepNo: number; text: string }> {
  const shownCard = stepCard(snapshot, buildCalculationInventory(snapshot), plan, visibleCard, entered);
  const earlier = entered.flatMap((e) => [e.valueText, shownValue(stepOf(e.stepNo).appValue)]);
  return plan.steps
    .filter((step) => step.stepNo >= from)
    .map((step) => ({ stepNo: step.stepNo, text: shownValue(step.appValue) }))
    .filter(({ text }) => text.length >= 8)
    .filter(({ text }) => !shownCard.inputs.some((input) => input.shown.includes(text)))
    .filter(({ text }) => !earlier.some((value) => value.includes(text)));
}

beforeEach(() => {
  store = { entries: [] };
  for (const fn of Object.values(SVC)) fn.mockReset();
  PHOTO.verificationPhotoUrl.mockReset();
  SVC.getEntries.mockImplementation(async () =>
    [...store.entries].sort((a, b) => a.stepNo - b.stepNo || a.n - b.n).map((e) => ({ ...e })),
  );
  SVC.submitEntry.mockImplementation(async (_id: string, stepNo: number, valueText: string, uid: string, evidence: Blob | null) => {
    const id = `s${stepNo}_1`;
    const stored: HandEntry = {
      id,
      stepNo,
      n: 1,
      kind: 'entry',
      valueText,
      correctsEntryId: null,
      reason: null,
      enteredBy: uid,
      enteredAt: AT,
      evidence: evidence === null ? null : evidenceOf(id),
    };
    store.entries.push(stored);
    return stored;
  });
  SVC.submitCorrection.mockImplementation(
    async (_id: string, stepNo: number, valueText: string, reason: string, uid: string, evidence: Blob | null) => {
      const chain = store.entries.filter((e) => e.stepNo === stepNo);
      const n = Math.max(...chain.map((e) => e.n)) + 1;
      const id = `s${stepNo}_${n}`;
      const stored: HandEntry = {
        id,
        stepNo,
        n,
        kind: 'correction',
        valueText,
        correctsEntryId: `s${stepNo}_${n - 1}`,
        reason: reason.trim(),
        enteredBy: uid,
        enteredAt: AT,
        evidence: evidence === null ? null : evidenceOf(id),
      };
      store.entries.push(stored);
      return stored;
    },
  );
});

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await new Promise((r) => setTimeout(r, 10));
});

// -- a. Blind: no entries ---------------------------------------------------------------

describe('80I2 5a - no entries: step 1 and no app value', () => {
  it('card "Step 1 of 103", its formula and inputs; no shown app value of 8+ characters in the section; no results', async () => {
    const section = await renderSection();
    expect(within(card()).getByText('Step 1 of 103')).toBeTruthy();
    const step1 = stepOf(1);
    expect(screen.getByTestId('step-formula').textContent).toBe(step1.readable);
    // Force step 1 is col_max([Cal. point]): no read, one aggregate. Step 2 is checked for reads.
    expect(screen.queryAllByTestId('step-input')).toHaveLength(step1.reads.length);
    const aggregates = screen.getAllByTestId('step-aggregate');
    expect(aggregates).toHaveLength(step1.aggregates.length);
    step1.aggregates.forEach((aggregate, i) => {
      expect(aggregates[i].textContent).toContain(aggregate.functionName);
      expect(aggregates[i].textContent).toContain(aggregate.column);
      expect(aggregates[i].textContent).toContain(aggregate.values.map((v) => shownValue(v)).join(', '));
      expect(aggregates[i].textContent).not.toContain('→');
    });
    expect(within(card()).getByText('Values are shown to 12 significant digits.')).toBeTruthy();
    const hidden = hiddenTexts(1, 1, []);
    expect(hidden.length).toBeGreaterThan(20);
    const text = section.textContent ?? '';
    for (const { stepNo, text: value } of hidden) expect(text.includes(value), `step ${stepNo}: ${value}`).toBe(false);
    expect(document.body.textContent).not.toContain('appValue');
    expect(screen.queryAllByTestId('result-row')).toHaveLength(0);
    expect(screen.getByTestId('hand-entry-progress').textContent).toBe('0 of 103 steps have a hand value; 0 do not agree.');
  });

  it('the card of the first step with reads shows each input: label or name, the name, its origin, the shown value', async () => {
    const withReads = plan.steps.find((step) => step.reads.length > 0)!;
    store.entries = entriesUpTo(withReads.stepNo - 1);
    await renderSection();
    expect(within(card()).getByText(`Step ${withReads.stepNo} of 103`)).toBeTruthy();
    const shownCard = stepCard(snapshot, buildCalculationInventory(snapshot), plan, withReads.stepNo, store.entries);
    const inputRows = screen.getAllByTestId('step-input');
    expect(inputRows).toHaveLength(withReads.reads.length);
    withReads.reads.forEach((read, i) => {
      const cells = within(inputRows[i]).getAllByRole('cell').map((cell) => cell.textContent);
      expect(cells).toEqual([read.label ?? read.name, read.name, shownCard.inputs[i].fromApp ? 'app value' : 'test data', shownValue(read.value)]);
    });
  });
});

// -- b. A number step -------------------------------------------------------------------

describe('80I2 5b - a number step: the Submit checks', () => {
  it('disabled without a photo, with "1,0", with " 1"; enabled with a number and a pasted PNG; submitEntry once', async () => {
    expect(isNumericStep(stepOf(1))).toBe(true);
    await renderSection();
    expect(submitButton().disabled).toBe(true);
    expect(submitReason()).toBe('The value cannot be stored: it is empty.');
    fireEvent.change(valueBox(1), { target: { value: '1,0' } });
    expect(submitButton().disabled).toBe(true);
    expect(submitReason()).toBe(NOT_A_NUMBER);
    fireEvent.change(valueBox(1), { target: { value: ' 1' } });
    expect(submitButton().disabled).toBe(true);
    expect(submitReason()).toBe('The value cannot be stored: it has spaces before or after it; type the value exactly, without them.');
    fireEvent.change(valueBox(1), { target: { value: '1e400' } });
    expect(submitReason()).toBe(NOT_A_NUMBER);
    fireEvent.change(valueBox(1), { target: { value: '30.0' } });
    expect(submitButton().disabled).toBe(true);
    expect(submitReason()).toBe(PHOTO_REQUIRED);
    const file = png();
    paste(pasteArea(card(), 'Calculator photo for step 1'), [file]);
    expect(submitButton().disabled).toBe(false);
    expect(submitReason()).toBeNull();
    expect(valueBox(1).value).toBe('30.0');
    fireEvent.click(submitButton());
    await waitFor(() => expect(SVC.submitEntry).toHaveBeenCalledTimes(1));
    expect(SVC.submitEntry).toHaveBeenCalledWith(RECORD_ID, 1, '30.0', UID, file);
  });
});

// -- c. Paste and choose ----------------------------------------------------------------

describe('80I2 5c - the photo: paste and choose a file', () => {
  it('a pasted PNG attaches; text only shows the no-image sentence; a GIF and an 11 MiB PNG are refused; a chosen JPEG attaches', async () => {
    await renderSection();
    const area = pasteArea(card(), 'Calculator photo for step 1');
    fireEvent.change(valueBox(1), { target: { value: '30' } });

    paste(area, [], true);
    expect(within(card()).getByText(NO_IMAGE)).toBeTruthy();
    expect(screen.queryByTestId('attached-photo')).toBeNull();

    paste(area, [png()], true);
    expect(screen.getByTestId('attached-photo').textContent).toContain('image/png, 10 bytes');
    expect(within(card()).queryByText(NO_IMAGE)).toBeNull();
    expect(submitButton().disabled).toBe(false);

    const gifIssue = 'The calculator photo is of type "image/gif"; it must be image/png or image/jpeg.';
    paste(area, [gif()]);
    expect(within(card()).getAllByText(gifIssue).length).toBeGreaterThanOrEqual(1);
    expect(submitButton().disabled).toBe(true);
    expect(submitReason()).toBe(gifIssue);

    const big = png(11 * 1024 * 1024);
    const bigIssue = `The calculator photo is ${11 * 1024 * 1024} bytes, over the ${10 * 1024 * 1024} allowed.`;
    paste(area, [big]);
    expect(submitButton().disabled).toBe(true);
    expect(submitReason()).toBe(bigIssue);

    fireEvent.click(within(card()).getByRole('button', { name: 'Remove photo' }));
    expect(screen.queryByTestId('attached-photo')).toBeNull();
    expect(submitReason()).toBe(PHOTO_REQUIRED);

    const chosen = jpeg();
    fireEvent.change(within(card()).getByLabelText('Or choose a file'), { target: { files: [chosen] } });
    expect(screen.getByTestId('attached-photo').textContent).toContain('image/jpeg, 12 bytes');
    expect(submitButton().disabled).toBe(false);
    fireEvent.click(submitButton());
    await waitFor(() => expect(SVC.submitEntry).toHaveBeenCalledWith(RECORD_ID, 1, '30', UID, chosen));
  });
});

// -- d. Results and the next step ------------------------------------------------------

describe('80I2 5d - entries for steps 1-5, one wrong', () => {
  it('5 result rows with the app values; the progress line; the card is step 6; steps 6-103 stay hidden', async () => {
    store.entries = entriesUpTo(5);
    store.entries[0] = { ...store.entries[0], valueText: '31' };
    const section = await renderSection();
    const rows = screen.getAllByTestId('result-row');
    expect(rows).toHaveLength(5);
    rows.forEach((row, i) => {
      const step = stepOf(i + 1);
      expect(row.textContent).toContain(shownValue(step.appValue));
      expect(row.textContent).toContain(i === 0 ? 'Does not agree (the relative difference is over 1e-8; relative difference' : 'Agrees');
    });
    expect(rows[0].textContent).toContain('3.23e-2');
    expect(screen.getByTestId('hand-entry-progress').textContent).toBe('5 of 103 steps have a hand value; 1 do not agree.');
    expect(within(card()).getByText('Step 6 of 103')).toBeTruthy();
    const hidden = hiddenTexts(6, 6, store.entries);
    expect(hidden.length).toBeGreaterThan(20);
    const text = section.textContent ?? '';
    for (const { stepNo, text: value } of hidden) expect(text.includes(value), `step ${stepNo}: ${value}`).toBe(false);
  });
});

// -- e. A successful submit -------------------------------------------------------------

describe('80I2 5e - after a successful submit', () => {
  it('the toast, the result line with the app value, the box and photo cleared, the card on step 2', async () => {
    await renderSection();
    fireEvent.change(valueBox(1), { target: { value: '30' } });
    paste(pasteArea(card(), 'Calculator photo for step 1'), [png()]);
    fireEvent.click(submitButton());
    expect(await within(card()).findByText('Step 2 of 103')).toBeTruthy();
    expect(screen.getAllByTestId('toast').map((t) => t.textContent)).toContain('Step 1 saved.');
    expect(screen.getByTestId('hand-entry-last-result').textContent).toBe(
      `Step 1: your value 30; app value ${shownValue(stepOf(1).appValue)}; Agrees`,
    );
    expect(valueBox(2).value).toBe('');
    expect(screen.queryByTestId('attached-photo')).toBeNull();
    expect(screen.getAllByTestId('result-row')).toHaveLength(1);
    expect(SVC.getEntries).toHaveBeenCalledTimes(2);
  });
});

// -- f. A refusal -----------------------------------------------------------------------

describe('80I2 5f - submitEntry refuses', () => {
  it('the sentence in the section and a toast; the typed value and the photo are kept', async () => {
    const sentence = `Template verification '${RECORD_ID}' cannot take a hand value for step 1: step 1 already has a value. Nothing was written.`;
    SVC.submitEntry.mockRejectedValue(new Error(sentence));
    await renderSection();
    fireEvent.change(valueBox(1), { target: { value: '30' } });
    paste(pasteArea(card(), 'Calculator photo for step 1'), [png()]);
    fireEvent.click(submitButton());
    expect((await screen.findByTestId('hand-entry-refusal')).textContent).toBe(sentence);
    await waitFor(() => expect(screen.getAllByTestId('toast').map((t) => t.textContent)).toContain(sentence));
    await waitFor(() => expect(SVC.getEntries).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(submitButton().disabled).toBe(false));
    expect(valueBox(1).value).toBe('30');
    expect(screen.getByTestId('attached-photo').textContent).toContain('image/png');
    expect(within(card()).getByText('Step 1 of 103')).toBeTruthy();
    expect(screen.queryByTestId('action-error')).toBeNull();
  });
});

// -- g. A text step ---------------------------------------------------------------------

describe('80I2 5g - a text step', () => {
  it('Submit is enabled with no photo; submitEntry with null', async () => {
    const textStep = plan.steps.find((step) => typeof step.appValue === 'string')!;
    expect(textStep).toBeTruthy();
    store.entries = entriesUpTo(textStep.stepNo - 1);
    await renderSection();
    expect(within(card()).getByText(`Step ${textStep.stepNo} of 103`)).toBeTruthy();
    const value = String(textStep.appValue);
    fireEvent.change(valueBox(textStep.stepNo), { target: { value } });
    expect(submitButton().disabled).toBe(false);
    expect(submitReason()).toBeNull();
    fireEvent.click(submitButton());
    await waitFor(() => expect(SVC.submitEntry).toHaveBeenCalledWith(RECORD_ID, textStep.stepNo, value, UID, null));
  });
});

// -- h. A correction --------------------------------------------------------------------

describe('80I2 5h - a correction of step 3', () => {
  it('the reason is required; submitCorrection with the new photo; the earlier value is listed with the reason', async () => {
    expect(MAX_VERIFICATION_TEXT_LENGTH).toBe(300);
    store.entries = entriesUpTo(5);
    store.entries[2] = { ...store.entries[2], valueText: '31.3' };
    await renderSection();
    // Only one form at a time: Correct on another row moves the form there.
    fireEvent.click(within(screen.getAllByTestId('result-row')[1]).getByRole('button', { name: 'Correct' }));
    expect(screen.getByText('Correction of step 2')).toBeTruthy();
    fireEvent.click(within(screen.getAllByTestId('result-row')[2]).getByRole('button', { name: 'Correct' }));
    expect(screen.getAllByTestId('correction-form')).toHaveLength(1);
    expect(screen.queryByText('Correction of step 2')).toBeNull();
    const form = screen.getByTestId('correction-form');
    expect(within(form).getByText('Correction of step 3')).toBeTruthy();
    const submit = within(form).getByRole('button', { name: 'Submit correction' }) as HTMLButtonElement;
    const reasonOf = () => within(form).queryByTestId('correction-reason')?.textContent ?? null;

    const value = String(stepOf(3).appValue);
    fireEvent.change(within(form).getByLabelText('New value for step 3'), { target: { value } });
    expect(reasonOf()).toBe(PHOTO_REQUIRED);
    const file = png();
    paste(pasteArea(form, 'Calculator photo for the correction of step 3'), [file]);
    expect(submit.disabled).toBe(true);
    expect(reasonOf()).toBe('A reason for the correction is required.');
    fireEvent.change(within(form).getByLabelText('Reason for the correction of step 3'), { target: { value: '   ' } });
    expect(reasonOf()).toBe('A reason for the correction is required.');
    fireEvent.change(within(form).getByLabelText('Reason for the correction of step 3'), { target: { value: 'x'.repeat(301) } });
    expect(reasonOf()).toBe('The reason is 301 characters, over the 300 allowed.');
    const reason = 'Typed 31.3 from a rounded display; the full value is used.';
    fireEvent.change(within(form).getByLabelText('Reason for the correction of step 3'), { target: { value: reason } });
    expect(submit.disabled).toBe(false);
    fireEvent.click(submit);
    await waitFor(() => expect(SVC.submitCorrection).toHaveBeenCalledWith(RECORD_ID, 3, value, reason, UID, file));
    const chain = await screen.findByTestId('chain-row');
    expect(chain.textContent).toContain(`Earlier value 31.3 (s3_1), replaced by s3_2 on ${AT.toLocaleString()} by Pat Preparer: ${reason}`);
    expect(within(chain).getByRole('button', { name: 'View photo' })).toBeTruthy();
    expect(screen.queryByTestId('correction-form')).toBeNull();
    expect(screen.getAllByTestId('result-row')[2].textContent).toContain('Agrees');
    expect(screen.getAllByTestId('toast').map((t) => t.textContent)).toContain('Correction of step 3 saved.');
  });

  it('Cancel closes the form', async () => {
    store.entries = entriesUpTo(5);
    await renderSection();
    fireEvent.click(within(screen.getAllByTestId('result-row')[1]).getByRole('button', { name: 'Correct' }));
    fireEvent.click(within(screen.getByTestId('correction-form')).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByTestId('correction-form')).toBeNull();
  });
});

// -- i. Without prepare -----------------------------------------------------------------

describe('80I2 5i - without the prepare permission', () => {
  it('no card, no Correct button, the permission sentence; the results are shown', async () => {
    store.entries = entriesUpTo(5);
    const section = await renderSection(false);
    expect(screen.queryByTestId('step-card')).toBeNull();
    expect(screen.queryAllByRole('button', { name: 'Correct' })).toHaveLength(0);
    expect(within(section).getByText(NO_PREPARE)).toBeTruthy();
    expect(screen.getAllByTestId('result-row')).toHaveLength(5);
  });
});

// -- j. All entered ---------------------------------------------------------------------

describe('80I2 5j - all 103 steps entered', () => {
  it('"All 103 steps have a hand value." and no card', async () => {
    store.entries = entriesUpTo(103);
    await renderSection();
    expect(screen.getByText('All 103 steps have a hand value.')).toBeTruthy();
    expect(screen.queryByTestId('step-card')).toBeNull();
    expect(screen.getAllByTestId('result-row')).toHaveLength(103);
    expect(screen.getByTestId('hand-entry-progress').textContent).toBe('103 of 103 steps have a hand value; 0 do not agree.');
  });
});

// -- k. View photo ----------------------------------------------------------------------

describe('80I2 5k - View photo', () => {
  it('calls verificationPhotoUrl with the entry evidence and opens the URL', async () => {
    store.entries = entriesUpTo(1);
    PHOTO.verificationPhotoUrl.mockResolvedValue('https://storage.example/photo-s1_1');
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    await renderSection();
    fireEvent.click(within(screen.getAllByTestId('result-row')[0]).getByRole('button', { name: 'View photo' }));
    await waitFor(() => expect(open).toHaveBeenCalledWith('https://storage.example/photo-s1_1', '_blank', 'noopener'));
    expect(PHOTO.verificationPhotoUrl).toHaveBeenCalledWith(store.entries[0].evidence);
  });

  it('a refused link is shown in the section; a text entry without a photo says "No photo"', async () => {
    const textStep = plan.steps.find((step) => typeof step.appValue === 'string')!;
    store.entries = entriesUpTo(textStep.stepNo);
    PHOTO.verificationPhotoUrl.mockRejectedValue(new Error('Firebase Storage: Object does not exist.'));
    vi.spyOn(window, 'open').mockReturnValue(null);
    await renderSection();
    const rows = screen.getAllByTestId('result-row');
    expect(rows[textStep.stepNo - 1].textContent).toContain('No photo');
    fireEvent.click(within(rows[0]).getByRole('button', { name: 'View photo' }));
    expect((await screen.findByTestId('hand-entry-refusal')).textContent).toBe('Firebase Storage: Object does not exist.');
    expect(window.open).not.toHaveBeenCalled();
  });
});

// -- l. A failed load -------------------------------------------------------------------

describe('80I2 5l - getEntries rejects', () => {
  it('the sentence in hand-entry-error with Reload; no action-error; Reload loads again', async () => {
    SVC.getEntries.mockRejectedValueOnce(new Error('Missing or insufficient permissions.'));
    await renderSection();
    const error = screen.getByTestId('hand-entry-error');
    expect(error.textContent).toContain('Missing or insufficient permissions.');
    expect(screen.queryByTestId('action-error')).toBeNull();
    expect(screen.queryByTestId('step-card')).toBeNull();
    fireEvent.click(within(error).getByRole('button', { name: 'Reload' }));
    expect(await within(await screen.findByTestId('step-card')).findByText('Step 1 of 103')).toBeTruthy();
    expect(screen.queryByTestId('hand-entry-error')).toBeNull();
    expect(SVC.getEntries).toHaveBeenCalledTimes(2);
  });
});
