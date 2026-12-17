/** @vitest-environment jsdom */
/**
 * phase80i3bReviewApprove.test.tsx
 *
 * Phase 80I3B Task 3 - the Template Verification page with the review of a
 * prepared record, Approve with the approver's signature, and the approved
 * record's view (TemplateVerificationReview.tsx; owner rulings V43, V49, V54,
 * V91, V96, V97).
 *
 * The page is rendered in a MemoryRouter as phase80i3CpConfirmationSection.test.tsx
 * renders it (its mocks and helpers copied, not imported), with `approve` added
 * to the service mock, the photo module mocked as
 * phase80i2HandEntrySection.test.tsx mocks it, and RecordSignOffModal stubbed
 * as phase80i2bPreparerSection.test.tsx stubs it. The records are built from
 * the real Force Rev.3 fixture.
 */

import React from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
// Phase 92: these page tests take 20-40 s under the full suite (Phase 91 run); the suite limit is 30 s.
vi.setConfig({ testTimeout: 90_000 });
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

// -- Mocks ------------------------------------------------------------------------------

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

const AUTH = vi.hoisted(() => ({
  currentUser: {
    uid: 'appr1',
    email: 'appr@example.com',
    firstName: 'Alex',
    lastName: 'Approver',
    role: 'admin',
    position: 'Laboratory manager' as string | undefined,
  },
  loading: false,
  isAdmin: false,
  logout: async () => undefined,
}));
vi.mock('../../contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => AUTH,
}));

const PERMS = vi.hoisted(() => ({ held: new Set<string>() }));
vi.mock('../../hooks/usePermission', () => ({
  usePermission: (permission: string) => ({ hasPermission: PERMS.held.has(permission), loading: false }),
}));
vi.mock('../../hooks/useUsers', () => ({
  useUsers: () => ({
    users: [
      { uid: 'prep1', email: 'prep@example.com', displayName: 'Pat Preparer', role: 'staff' },
      { uid: 'appr1', email: 'appr@example.com', firstName: 'Alex', lastName: 'Approver', role: 'admin' },
    ],
    loading: false,
    error: null,
  }),
}));

const SVC = vi.hoisted(() => ({
  getRanges: vi.fn(),
  saveRanges: vi.fn(),
  createDraft: vi.fn(),
  saveSets: vi.fn(),
  lockSets: vi.fn(),
  confirmSample: vi.fn(),
  deleteDraft: vi.fn(),
  deleteLeftoverEvidence: vi.fn(),
  deleteUnnamedEvidence: vi.fn(),
  listForTemplate: vi.fn(),
  getEntries: vi.fn(),
  submitEntry: vi.fn(),
  submitCorrection: vi.fn(),
  setCalculator: vi.fn(),
  setPlatformValidationReport: vi.fn(),
  signPrepared: vi.fn(),
  getConfirmations: vi.fn(),
  confirmFormula: vi.fn(),
  approve: vi.fn(),
}));
vi.mock('../../services/templateVerificationService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/templateVerificationService')>()),
  templateVerificationService: SVC,
}));

const TPL = vi.hoisted(() => ({ getTemplateById: vi.fn(), getAllVersions: vi.fn() }));
vi.mock('../../services/recorderTemplateService', () => ({ recorderTemplateService: TPL }));

const PHOTO = vi.hoisted(() => ({ verificationPhotoUrl: vi.fn() }));
vi.mock('../../services/templateVerificationPhoto', () => PHOTO);

/** The signature the stubbed modal confirms. */
const MODAL = vi.hoisted(() => ({ signatureData: 'data:image/png;base64,AAAA' }));
vi.mock('../../modules/recorder/components/RecordSignOffModal', async () => {
  const { createElement } = await import('react');
  const RecordSignOffModal = (props: {
    title: string;
    signerName: string;
    signerPosition?: string;
    onCancel: () => void;
    onConfirm: (signature: unknown) => void;
  }) =>
    createElement(
      'div',
      { role: 'dialog', 'aria-label': props.title },
      createElement('p', { 'data-testid': 'modal-signer' }, `${props.signerName} / ${props.signerPosition ?? ''}`),
      createElement(
        'button',
        {
          type: 'button',
          onClick: () =>
            props.onConfirm({
              signatureData: MODAL.signatureData,
              signerName: props.signerName,
              signedDate: new Date('2026-11-23T09:00:00.000Z'),
              ...(props.signerPosition ? { signerPosition: props.signerPosition } : {}),
            }),
        },
        'Confirm test signature',
      ),
    );
  return { RecordSignOffModal, default: RecordSignOffModal };
});

import { TemplateVerificationPage } from '../TemplateVerificationPage';
import { useToast } from '../../hooks/useToast';
import { FORCE_REV3_TEMPLATE } from '../../services/__tests__/fixtures/forceIso7500Rev3Template';
import { DEFAULT_TEMPLATE_RANGES } from '../../services/templateVerification/defaultRanges';
import { buildDraftContent, conclusionOf, planFromSets } from '../../services/templateVerification/verificationRecord';
import { buildCalculationInventory, type CalculationInventory } from '../../services/templateVerification/calculationInventory';
import { isNumericStep } from '../../services/templateVerification/verificationEvidence';
import { shownValue } from '../../services/templateVerification/handEntryModel';
import { CP_CONFIRMATION_TEXT } from '../../services/templateVerification/cpConfirmationModel';
import { REVIEW_TEXT } from '../../services/templateVerification/reviewModel';
import type { StoredTemplateRanges } from '../../services/templateVerificationService';
import type { CoverageReport } from '../../services/templateVerification/mockupGenerator';
import type { MockInputSet } from '../../services/templateVerification/mockupInputSet';
import type { SamplePlan, SampleStep } from '../../services/templateVerification/samplePlan';
import type { RecorderTemplate, RecorderTemplateVersion } from '../../types';
import type {
  CpConfirmation,
  HandEntry,
  TemplateVerification,
  VerificationEvidence,
  VerificationSignature,
} from '../../types/templateVerification';

// -- The data ---------------------------------------------------------------------------

const TID = 'published-force-template';
const RECORD_ID = `${TID}_v2`;
const UID = 'appr1';
const APPROVE = 'templateVerification.approve';
const AT = new Date('2026-11-20T03:00:00.000Z');
const CP_HEADING = 'Formula confirmation against the CP';
const REVIEW = 'Review of the verification';
const APPROVAL = 'Approval';
const CALCULATOR = 'Casio fx-991EX';
const REPORT = 'pvr-2026-11-12.md';

function templateAt(version: number): RecorderTemplate {
  return { ...FORCE_REV3_TEMPLATE, id: TID, name: 'Force Rev.3 (published)', status: 'active', version };
}

function versionDoc(version: number): RecorderTemplateVersion {
  return { id: `${TID}_v${version}`, templateId: TID, version, snapshot: templateAt(version), publishedAt: AT, publishedBy: 'admin1' };
}

const RANGES_KEYED = { ...DEFAULT_TEMPLATE_RANGES[0].ranges, templateId: TID };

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

function draftRecord(over: Partial<TemplateVerification> = {}): TemplateVerification {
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
    setsLockedAt: null,
    setsLockedBy: null,
    planJson: null,
    sampleConfirmedAt: null,
    sampleConfirmedBy: null,
    calculatorUsed: null,
    platformValidationReport: null,
    cpCode: null,
    preparedSignature: null,
    approvedSignature: null,
    conclusionJson: null,
    createdAt: AT,
    createdBy: 'prep1',
    updatedAt: AT,
    updatedBy: 'prep1',
    ...over,
  };
}

const lockedRecord = (over: Partial<TemplateVerification> = {}) =>
  draftRecord({ setsLockedAt: new Date('2026-11-19T04:00:00.000Z'), setsLockedBy: 'prep1', planJson, ...over });
const confirmedRecord = (over: Partial<TemplateVerification> = {}) =>
  lockedRecord({ sampleConfirmedAt: new Date('2026-11-19T05:00:00.000Z'), sampleConfirmedBy: 'prep1', ...over });

function signature(uid: string, name: string, at: string): VerificationSignature {
  return { signatureData: 'data:image/png;base64,AAAA', signerName: name, signedDate: new Date(at), signedByUid: uid } as VerificationSignature;
}

/** A prepared record: signed by 'prep1', both texts filled in. */
const preparedRecord = (over: Partial<TemplateVerification> = {}) =>
  confirmedRecord({
    status: 'prepared',
    calculatorUsed: CALCULATOR,
    platformValidationReport: REPORT,
    cpCode: 'SCS-CP-01',
    preparedSignature: signature('prep1', 'Pat Preparer', '2026-11-21T06:00:00.000Z'),
    ...over,
  });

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
    reason: n === 1 ? null : 'typing error on the calculator',
    enteredBy: by,
    enteredAt: AT,
    evidence: isNumericStep(step) ? evidenceOf(`s${step.stepNo}_${n}`) : null,
  };
}

/** Every step entered by 'prep1' with its app value (so it agrees), each number step with its photo. */
const agreeingEntries = (): HandEntry[] => plan.steps.map((step) => entryOf(step, 1, String(step.appValue)));

/** A value that does not agree with the step's app value. */
const wrongValue = (step: SampleStep): string =>
  typeof step.appValue === 'number' ? String(step.appValue * 2 + 1) : `${String(step.appValue)}x`;

const numberSteps = () => plan.steps.filter((step) => isNumericStep(step));

const storedRanges = (): StoredTemplateRanges => ({ templateId: TID, ranges: RANGES_KEYED, updatedAt: AT, updatedBy: 'appr1' });

let store: { records: TemplateVerification[]; entries: HandEntry[]; confirmations: CpConfirmation[] };

function storedConfirmation(itemKey: string, n: number, over: Partial<CpConfirmation> = {}): CpConfirmation {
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
    confirmedBy: UID,
    confirmedAt: new Date(Date.UTC(2026, 10, 21, 8, n)),
    ...over,
  };
}

const allConfirmed = (): CpConfirmation[] => inventory.items.map((item) => storedConfirmation(item.key, 1));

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

async function renderPage(): Promise<void> {
  render(
    <MemoryRouter initialEntries={[`/recorder-templates/${TID}/verification`]}>
      <Routes>
        <Route
          path="/recorder-templates/:templateId/verification"
          element={
            <>
              <TemplateVerificationPage />
              <Toasts />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByText('Template Verification');
  await waitFor(() => expect(screen.queryByText('Loading…')).toBeNull());
}

const toasts = () => screen.queryAllByTestId('toast').map((t) => t.textContent);
const recordSection = () => screen.getByRole('region', { name: 'Verification record' });
const review = () => screen.getByRole('region', { name: REVIEW });
const approval = () => screen.getByRole('region', { name: APPROVAL });
const cpSection = () => screen.getByRole('region', { name: CP_HEADING });
const summaryText = () => within(review()).getByTestId('review-summary').textContent ?? '';
const reviewSteps = () => within(review()).getAllByTestId('review-step');
const stepBlock = (stepNo: number) => reviewSteps()[plan.steps.findIndex((step) => step.stepNo === stepNo)];
const approveButton = () => within(approval()).getByRole('button', { name: 'Approve' }) as HTMLButtonElement;
const blockers = () =>
  Array.from(within(approval()).queryByTestId('approve-blockers')?.querySelectorAll('li') ?? []).map((li) => li.textContent);

/** Waits for the hand values (review steps) and the confirmations (CP totals) to be loaded. */
async function settled(): Promise<void> {
  await within(await screen.findByRole('region', { name: REVIEW })).findAllByTestId('review-step');
  await within(await screen.findByRole('region', { name: CP_HEADING })).findByTestId('cp-totals');
}

/** 3i: the review and approval regions never write a signature line. */
function expectNoSignatureText(): void {
  for (const name of [REVIEW, APPROVAL]) {
    const region = screen.queryByRole('region', { name });
    if (region === null) continue;
    for (const element of Array.from(region.querySelectorAll('*'))) {
      expect(element.textContent ?? '').not.toMatch(/^(Prepared|Approved) by:/);
    }
  }
}

/** Every button inside the record section is "View photo" or "Reload hand values". */
function expectOnlyReadButtons(): void {
  for (const b of within(recordSection()).queryAllByRole('button')) {
    expect(['View photo', 'Reload hand values', 'Download report']).toContain(b.textContent);
  }
}

beforeEach(() => {
  PERMS.held = new Set([APPROVE]);
  AUTH.currentUser.uid = UID;
  AUTH.currentUser.position = 'Laboratory manager';
  store = { records: [preparedRecord()], entries: agreeingEntries(), confirmations: allConfirmed() };
  for (const fn of Object.values(SVC)) fn.mockReset();
  for (const fn of Object.values(TPL)) fn.mockReset();
  PHOTO.verificationPhotoUrl.mockReset();
  TPL.getTemplateById.mockImplementation(async () => templateAt(2));
  TPL.getAllVersions.mockImplementation(async () => [versionDoc(1), versionDoc(2)]);
  SVC.listForTemplate.mockImplementation(async () => store.records.map((r) => ({ ...r })));
  SVC.getRanges.mockImplementation(async () => storedRanges());
  SVC.getEntries.mockImplementation(async () => store.entries.map((e) => ({ ...e })));
  SVC.getConfirmations.mockImplementation(async () =>
    [...store.confirmations]
      .sort((a, b) => (a.itemKey < b.itemKey ? -1 : a.itemKey > b.itemKey ? 1 : a.n - b.n))
      .map((c) => ({ ...c })),
  );
});

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await new Promise((r) => setTimeout(r, 10));
});

// -- a-c. The review of a prepared record ------------------------------------------------------

describe('80I3B 3a-3c - the review of a prepared record', () => {
  it('a: after the "Prepared by" line: the summary, the texts, and one block per step with its formula, inputs and values', async () => {
    await renderPage();
    await settled();
    const prepared = within(recordSection()).getByText(/^Prepared by: Pat Preparer, /);
    expect(recordSection().contains(review())).toBe(true);
    expect(prepared.compareDocumentPosition(review()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await waitFor(() => expect(summaryText()).toContain('57 / 57 formulas confirmed against the CP, 0 not per CP'));
    const summary = summaryText();
    expect(summary).toContain(`${plan.steps.length} steps, 0 do not agree`);
    expect(summary).toContain('Conclusion that will be stored: all steps agree and every formula conforms to the CP');
    expect(summary).toContain(`Calculator used: ${CALCULATOR}`);
    expect(summary).toContain(`Platform Validation Report: ${REPORT}`);
    const blocks = reviewSteps();
    expect(blocks).toHaveLength(plan.steps.length);
    plan.steps.forEach((step, i) => {
      const block = within(blocks[i]);
      expect(blocks[i].querySelector('h4')?.textContent).toBe(`Step ${step.stepNo} of ${plan.steps.length}`);
      expect(block.getByTestId('review-formula').textContent).toBe(step.readable);
      if (step.reads.length > 0) {
        expect(block.getByRole('table', { name: `Inputs of step ${step.stepNo}` })).toBeTruthy();
        expect(block.getAllByTestId('review-input')).toHaveLength(step.reads.length);
      }
      expect(block.getByTestId('review-hand-value').textContent).toBe(String(step.appValue));
      expect(block.getByTestId('review-app-value').textContent).toBe(shownValue(step.appValue));
      expect(block.getByTestId('review-result-text').textContent).toBe('Agrees');
      expect(block.queryAllByRole('button', { name: 'View photo' })).toHaveLength(isNumericStep(step) ? 1 : 0);
      if (!isNumericStep(step)) expect(block.getByText('No photo')).toBeTruthy();
    });
    expect(within(review()).queryAllByRole('textbox')).toHaveLength(0);
    expect(review().querySelectorAll('input, form')).toHaveLength(0);
    expect(approveButton().disabled).toBe(false);
    expect(within(approval()).queryByTestId('approve-blockers')).toBeNull();
  });

  it('b: a corrected step shows the earlier value and the reason; "View photo" opens the photo of that entry', async () => {
    const step = numberSteps()[1];
    const earlier = '1.5';
    store.entries = [
      ...agreeingEntries().map((entry) => (entry.stepNo === step.stepNo ? entryOf(step, 1, earlier) : entry)),
      entryOf(step, 2, String(step.appValue)),
    ];
    PHOTO.verificationPhotoUrl.mockResolvedValue('https://storage.example/photo-corrected');
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    await renderPage();
    await settled();
    const block = stepBlock(step.stepNo);
    const chain = within(block).getByTestId('review-chain');
    expect(chain.textContent).toMatch(
      new RegExp(`^Earlier value ${earlier.replace('.', '\\.')} \\(s${step.stepNo}_1\\), replaced by s${step.stepNo}_2 on .+ by Pat Preparer: typing error on the calculator`),
    );
    expect(within(block).getByTestId('review-hand-value').textContent).toBe(String(step.appValue));
    const photos = within(block).getAllByRole('button', { name: 'View photo' });
    expect(photos).toHaveLength(2);
    fireEvent.click(photos[0]);
    await waitFor(() => expect(open).toHaveBeenCalledWith('https://storage.example/photo-corrected', '_blank', 'noopener'));
    expect(PHOTO.verificationPhotoUrl).toHaveBeenCalledWith(evidenceOf(`s${step.stepNo}_2`));
  });

  it('c: a step that disagrees and a formula "not per CP": both listed, NOT all agree; Approve disabled (app fix 42)', async () => {
    const step = numberSteps()[0];
    const item = inventory.items[5];
    store.entries = [...agreeingEntries(), entryOf(step, 2, wrongValue(step))];
    store.confirmations = [...allConfirmed(), storedConfirmation(item.key, 2, { conforms: false })];
    await renderPage();
    await settled();
    await waitFor(() => expect(summaryText()).toContain('57 / 57 formulas confirmed against the CP, 1 not per CP'));
    const summary = summaryText();
    expect(summary).toContain(`${plan.steps.length} steps, 1 do not agree: steps ${step.stepNo}`);
    expect(summary).toContain(`1 not per CP: ${item.label}`);
    expect(summary).toContain('Conclusion that will be stored: NOT all agree');
    expect(within(stepBlock(step.stepNo)).getByTestId('review-result-text').textContent).toMatch(/^Does not agree/);
    await waitFor(() => expect(approveButton().disabled).toBe(true));
    expect(blockers()).toEqual([REVIEW_TEXT.notAllAgree]);
  });
});

// -- d. Approve's blockers ---------------------------------------------------------------------

describe('80I3B 3d - why Approve is disabled', () => {
  it.each<[string, () => void, () => string]>([
    [
      "the user is the preparer ('prep1')",
      () => {
        AUTH.currentUser.uid = 'prep1';
        store.entries = agreeingEntries().map((entry) => ({ ...entry, enteredBy: 'tech1' }));
        store.confirmations = allConfirmed().map((c) => ({ ...c, confirmedBy: 'prep1' }));
      },
      () => REVIEW_TEXT.isPreparer,
    ],
    [
      "an entry by 'appr1'",
      () => {
        const step = plan.steps[4];
        store.entries = agreeingEntries().map((entry) => (entry.stepNo === step.stepNo ? { ...entry, enteredBy: UID } : entry));
      },
      () => REVIEW_TEXT.enteredByApprover([plan.steps[4].stepNo]),
    ],
    ['one formula unconfirmed', () => (store.confirmations = allConfirmed().slice(1)), () => REVIEW_TEXT.unconfirmed(1)],
    ['a blank Position', () => (AUTH.currentUser.position = '  '), () => REVIEW_TEXT.positionBlank],
    [
      'getConfirmations rejects',
      () =>
        SVC.getConfirmations.mockImplementation(async () => {
          throw new Error('Missing or insufficient permissions.');
        }),
      () => REVIEW_TEXT.notLoaded,
    ],
  ])('%s: Approve disabled with that reason alone', async (_name, setUp, reason) => {
    setUp();
    await renderPage();
    await within(await screen.findByRole('region', { name: REVIEW })).findAllByTestId('review-step');
    await waitFor(() => expect(blockers()).toEqual([reason()]));
    expect(approveButton().disabled).toBe(true);
  });

  it("every formula confirmed by the preparer ('prep1'): Approve enabled (2026-11-27)", async () => {
    store.confirmations = allConfirmed().map((c) => ({ ...c, confirmedBy: 'prep1' }));
    await renderPage();
    await within(await screen.findByRole('region', { name: REVIEW })).findAllByTestId('review-step');
    await waitFor(() => expect(approveButton().disabled).toBe(false));
    expect(blockers()).toEqual([]);
  });

  it('without the approve permission: only the permission sentence, no Approve button', async () => {
    PERMS.held = new Set();
    await renderPage();
    await settled();
    expect(approval().textContent).toBe(`${APPROVAL}${REVIEW_TEXT.noPermission}`);
    expect(within(approval()).queryAllByRole('button')).toHaveLength(0);
  });
});

// -- e, f. Approving ---------------------------------------------------------------------------

describe('80I3B 3e-3f - Approve', () => {
  it('e: the modal; approve receives the signature with signedByUid; the toast; the record is then approved', async () => {
    SVC.approve.mockImplementation(async (id: string, signed: VerificationSignature) => {
      const conclusion = conclusionOf(plan, store.entries, store.confirmations, inventory);
      store.records = store.records.map((r) =>
        r.id === id ? { ...r, status: 'approved', approvedSignature: signed, conclusionJson: JSON.stringify(conclusion) } : r,
      );
      return store.records[0];
    });
    await renderPage();
    await settled();
    await waitFor(() => expect(approveButton().disabled).toBe(false));
    fireEvent.click(approveButton());
    const dialog = screen.getByRole('dialog', { name: `Approve verification ${RECORD_ID}` });
    expect(within(dialog).getByTestId('modal-signer').textContent).toBe('Alex Approver / Laboratory manager');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm test signature' }));
    await waitFor(() => expect(toasts()).toContain(`Verification ${RECORD_ID} approved.`));
    expect(SVC.approve).toHaveBeenCalledTimes(1);
    expect(SVC.approve).toHaveBeenCalledWith(
      RECORD_ID,
      {
        signatureData: 'data:image/png;base64,AAAA',
        signerName: 'Alex Approver',
        signedDate: new Date('2026-11-23T09:00:00.000Z'),
        signerPosition: 'Laboratory manager',
        signedByUid: UID,
      },
      UID,
    );
    await waitFor(() => expect(within(recordSection()).getByText(/^Approved by: Alex Approver, /)).toBeTruthy());
    expect(screen.queryByRole('region', { name: APPROVAL })).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(summaryText()).toContain('Stored conclusion: all steps agree and every formula conforms to the CP');
  });

  it('f: approve refuses: the message in the Approval section and in a toast; the record is still prepared', async () => {
    const message = `Verification '${RECORD_ID}' cannot be approved: it is approved, and an approved record never changes.`;
    SVC.approve.mockRejectedValue(new Error(message));
    await renderPage();
    await settled();
    await waitFor(() => expect(approveButton().disabled).toBe(false));
    fireEvent.click(approveButton());
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirm test signature' }));
    await waitFor(() => expect(toasts()).toContain(message));
    expect(within(approval()).getByTestId('approve-refusal').textContent).toBe(message);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(within(recordSection()).getByText('prepared')).toBeTruthy();
    expect(within(recordSection()).queryByText(/^Approved by:/)).toBeNull();
    expect(SVC.approve).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(approveButton().disabled).toBe(false));
  });
});

// -- g-i. The approved view; a draft; no signature text -------------------------------------------

describe('80I3B 3g-3i - the approved record, a draft', () => {
  const approvedRecord = (agreeing: number) =>
    preparedRecord({
      status: 'approved',
      approvedSignature: signature(UID, 'Alex Approver', '2026-11-22T07:00:00.000Z'),
      conclusionJson: JSON.stringify({
        stepsTotal: plan.steps.length,
        stepsDisagree: [agreeing],
        itemsTotal: 57,
        itemsNotConforming: [],
        allAgree: false,
      }),
    });

  it.each([
    ['with the approve permission', true],
    ['without the approve permission', false],
  ])('g: the STORED conclusion (not recomputed), both name lines, the CP section read only, no Approval (%s)', async (_name, held) => {
    PERMS.held = held ? new Set([APPROVE]) : new Set();
    const agreeing = plan.steps[6].stepNo;
    store.records = [approvedRecord(agreeing)];
    await renderPage();
    await settled();
    const summary = summaryText();
    expect(summary).toContain('Stored conclusion: NOT all agree');
    expect(summary).toContain(`${plan.steps.length} steps, 1 do not agree: steps ${agreeing}`);
    expect(summary).toContain('57 formulas confirmed against the CP, 0 not per CP');
    expect(summary).not.toContain('Conclusion that will be stored');
    // The entries say the step agrees; the stored conclusion is what is shown.
    expect(within(stepBlock(agreeing)).getByTestId('review-result-text').textContent).toBe('Agrees');
    expect(within(recordSection()).getByText(/^Prepared by: Pat Preparer, /)).toBeTruthy();
    expect(within(recordSection()).getByText(/^Approved by: Alex Approver, /)).toBeTruthy();
    expect(within(cpSection()).getAllByTestId('cp-row')).toHaveLength(57);
    expect(within(cpSection()).queryAllByRole('radio')).toHaveLength(0);
    expect(within(cpSection()).queryAllByRole('textbox')).toHaveLength(0);
    expect(within(cpSection()).queryByRole('button', { name: 'Confirm formula' })).toBeNull();
    expect(within(cpSection()).queryByRole('button', { name: 'Change confirmation' })).toBeNull();
    expect(within(cpSection()).queryByText(CP_CONFIRMATION_TEXT.noPermission)).toBeNull();
    expect(screen.queryByRole('region', { name: APPROVAL })).toBeNull();
    expectOnlyReadButtons();
    expect(within(recordSection()).queryAllByRole('button', { name: 'View photo' }).length).toBe(numberSteps().length);
    expectNoSignatureText();
  });

  it('g: a stored conclusion that cannot be read: the problem in red, nothing recomputed', async () => {
    store.records = [preparedRecord({ status: 'approved', approvedSignature: signature(UID, 'Alex Approver', '2026-11-22T07:00:00.000Z'), conclusionJson: '{"a":1}' })];
    await renderPage();
    await settled();
    expect(summaryText()).toContain(REVIEW_TEXT.storedConclusionInvalid);
    expect(summaryText()).not.toContain('all steps agree');
  });

  it('h: a draft (locked, sample confirmed): no review region and no Approval region', async () => {
    store.records = [confirmedRecord()];
    store.entries = [];
    await renderPage();
    await within(await screen.findByRole('region', { name: CP_HEADING })).findByTestId('cp-totals');
    expect(await screen.findByRole('region', { name: 'Preparer' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: REVIEW })).toBeNull();
    expect(screen.queryByRole('region', { name: APPROVAL })).toBeNull();
    expect(screen.queryAllByTestId('review-step')).toHaveLength(0);
  });

  it('i: no signature text in the review or the approval; no role="status" once loading is done', async () => {
    await renderPage();
    await settled();
    await waitFor(() => expect(summaryText()).toContain('57 / 57'));
    expectNoSignatureText();
    expect(screen.queryAllByRole('status')).toHaveLength(0);
    cleanup();
    store.records = [approvedRecord(plan.steps[0].stepNo)];
    await renderPage();
    await settled();
    expectNoSignatureText();
    expect(screen.queryAllByRole('status')).toHaveLength(0);
  });
});
