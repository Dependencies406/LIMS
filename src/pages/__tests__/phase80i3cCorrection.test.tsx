/** @vitest-environment jsdom */
/**
 * phase80i3cCorrection.test.tsx
 *
 * Phase 80I3C Task 4 - the Template Verification page's Correction section
 * (start a correction of the approved record, the reason of a correction draft)
 * and the read-only view of an older approved record (owner rulings V92,
 * V99-V104).
 *
 * The mocks, records and helpers are copied from phase80i3bReviewApprove.test.tsx
 * (not imported), with `createCorrection` and `setCorrectionReason` added to the
 * service mock. The records are built from the real Force Rev.3 fixture.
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
  // 80I3C
  createCorrection: vi.fn(),
  setCorrectionReason: vi.fn(),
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
import { buildDraftContent, planFromSets } from '../../services/templateVerification/verificationRecord';
import { buildCalculationInventory, type CalculationInventory } from '../../services/templateVerification/calculationInventory';
import { isNumericStep } from '../../services/templateVerification/verificationEvidence';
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
const CORRECTION_ID = `${TID}_v2_c2`;
const UID = 'appr1';
const APPROVE = 'templateVerification.approve';
const AT = new Date('2026-11-20T03:00:00.000Z');
const CP_HEADING = 'Formula confirmation against the CP';
const REVIEW = 'Review of the verification';
const CALCULATOR = 'Casio fx-991EX';
const REPORT = 'pvr-2026-11-12.md';
const REASON_LABEL = 'Reason for the correction';
const STORED_REASON = 'The CP clause 5.2 was revised';

// The sentences the page writes (80I3C Task 3b), written out here as the prompt gives them.
const REASON_FIRST = 'Write the reason for the correction first.';
const REASON_UNCHANGED = 'The reason is unchanged.';
const REASON_FROZEN = 'The reason is frozen: the preparer has signed.';
const REASON_APPROVER_ONLY = "Only a holder of the permission 'templateVerification.approve' can change the reason.";
const NO_APPROVE = "You do not hold the permission 'templateVerification.approve'.";
const confirmText = (id: string) =>
  `Start a correction of ${id}? A new verification draft is made from the same version, with new test data; ` +
  `nothing is copied. ${id} stays in force until the correction is approved.`;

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
    preparedSignature: signature('prep1', 'Pat Preparer', '2026-11-21T06:00:00.000Z'),
    ...over,
  });

/** An approved record (the stored conclusion as phase80i3bReviewApprove.test.tsx 3g stores it). */
const approvedRecord = (over: Partial<TemplateVerification> = {}) =>
  preparedRecord({
    status: 'approved',
    approvedSignature: signature(UID, 'Alex Approver', '2026-11-22T07:00:00.000Z'),
    conclusionJson: JSON.stringify({
      stepsTotal: plan.steps.length,
      stepsDisagree: [plan.steps[0].stepNo],
      itemsTotal: 57,
      itemsNotConforming: [],
      allAgree: false,
    }),
    ...over,
  });

/** The fields of the correction `_v2_c2` of `_v2`. */
const AS_CORRECTION: Partial<TemplateVerification> = {
  id: CORRECTION_ID,
  correctionNo: 2,
  supersedes: RECORD_ID,
  correctionReason: STORED_REASON,
  createdBy: 'appr1',
};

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

/**
 * 81D (V164): every toast message drawn so far in the current test, in order. A toast is removed after 3 s of real
 * time (src/hooks/useToast.tsx), so a test that reads the screen only after a slow reload can miss a toast that was
 * shown. Emptied in beforeEach; a toast id is recorded once, so a toast left over from an earlier test is not counted.
 */
const shownToasts: string[] = [];
const seenToastIds = new Set<string>();

function Toasts() {
  const { toasts } = useToast();
  React.useEffect(() => {
    for (const t of toasts) {
      if (seenToastIds.has(t.id)) continue;
      seenToastIds.add(t.id);
      shownToasts.push(t.message);
    }
  }, [toasts]);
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
const correction = () => screen.getByRole('region', { name: 'Correction' });
const viewedSection = () => screen.getByRole('region', { name: 'Viewed record' });
const reasonBox = () => within(correction()).getByLabelText(REASON_LABEL) as HTMLTextAreaElement;
const startButton = () => within(correction()).getByRole('button', { name: 'Start a correction' }) as HTMLButtonElement;
const saveReasonButton = () => within(correction()).getByRole('button', { name: 'Save reason' }) as HTMLButtonElement;
const rowOf = (id: string) => screen.getByText(id, { selector: 'td' }).closest('tr') as HTMLTableRowElement;

/** Waits for the record section's hand values (review steps) and confirmations (CP totals) to be loaded. */
async function settled(): Promise<void> {
  await within(await screen.findByRole('region', { name: REVIEW })).findAllByTestId('review-step');
  await within(await screen.findByRole('region', { name: CP_HEADING })).findByTestId('cp-totals');
}

/** Waits for a draft's CP section (the only section of a draft that loads). */
async function draftSettled(): Promise<void> {
  await within(await screen.findByRole('region', { name: CP_HEADING })).findByTestId('cp-totals');
}

/** Every button inside the record section is "View photo" or "Reload hand values". */
function expectOnlyReadButtons(): void {
  for (const b of within(recordSection()).queryAllByRole('button')) {
    expect(['View photo', 'Reload hand values', 'Download report']).toContain(b.textContent);
  }
}

beforeEach(() => {
  shownToasts.length = 0;
  PERMS.held = new Set([APPROVE]);
  AUTH.currentUser.uid = UID;
  AUTH.currentUser.position = 'Laboratory manager';
  store = { records: [approvedRecord()], entries: agreeingEntries(), confirmations: allConfirmed() };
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

// -- a-c. Start a correction of the approved record -------------------------------------------

describe('80I3C a-c - Start a correction', () => {
  it('a: with approve: disabled until a reason; asked first; createCorrection(TID, 2, text, uid) once; toast; the new draft shown', async () => {
    let finish: () => void = () => undefined;
    SVC.createCorrection.mockImplementation(
      (_templateId: string, _version: number, reason: string) =>
        new Promise((resolve) => {
          finish = () => {
            const created = draftRecord({ ...AS_CORRECTION, correctionReason: reason.trim() });
            store.records = [...store.records, created];
            resolve(created);
          };
        }),
    );
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    // An approved record of version 1 too, so the table has an Open button while the correction is created.
    store.records = [approvedRecord({ id: `${TID}_v1`, version: 1 }), approvedRecord()];
    await renderPage();
    await settled();
    expect(startButton().disabled).toBe(true);
    expect(within(correction()).getByText(REASON_FIRST)).toBeTruthy();
    expect(reasonBox().value).toBe('');
    // Blank (spaces only) is still no reason.
    fireEvent.change(reasonBox(), { target: { value: '   ' } });
    expect(startButton().disabled).toBe(true);
    fireEvent.change(reasonBox(), { target: { value: 'The CP clause 5.2 was revised' } });
    expect(startButton().disabled).toBe(false);
    expect(within(correction()).queryByText(REASON_FIRST)).toBeNull();
    expect(SVC.createCorrection).not.toHaveBeenCalled();

    fireEvent.click(startButton());
    expect(confirm).toHaveBeenCalledWith(confirmText(RECORD_ID));
    expect(await screen.findByText('Generating test data...')).toBeTruthy();
    expect(SVC.createCorrection).toHaveBeenCalledTimes(1);
    expect(SVC.createCorrection).toHaveBeenCalledWith(TID, 2, 'The CP clause 5.2 was revised', UID);
    // While it runs the new buttons are disabled; the only buttons left enabled (but the back link) are the review
    // section's read buttons, which 80I3B did not make busy-aware (they change nothing).
    expect(startButton().disabled).toBe(true);
    expect(reasonBox().disabled).toBe(true);
    for (const b of within(rowOf(`${TID}_v1`)).getAllByRole('button')) expect((b as HTMLButtonElement).disabled).toBe(true);
    const enabled = screen
      .getAllByRole('button')
      .filter((b) => b.textContent !== '← Template Verification' && !(b as HTMLButtonElement).disabled)
      .map((b) => b.textContent);
    for (const label of enabled) expect(['View photo', 'Reload hand values']).toContain(label);
    expect(SVC.listForTemplate).toHaveBeenCalledTimes(1);

    finish();
    expect(await screen.findByText(`Verification ${CORRECTION_ID}`)).toBeTruthy();
    // 81D (V164): read from the record of shown toasts, not the screen; the toast may be gone by now on a slow PC.
    await waitFor(() => expect(shownToasts.filter((m) => m === 'Correction draft created.')).toHaveLength(1));
    expect(SVC.listForTemplate).toHaveBeenCalledTimes(2);
    expect(SVC.createCorrection).toHaveBeenCalledTimes(1);
    // The new draft: its correction line, its reason in the box (approve held), no Start a correction.
    await draftSettled();
    expect(within(correction()).getByTestId('correction-line').textContent).toBe(`Correction 1 of v2: corrects ${RECORD_ID}`);
    expect(reasonBox().value).toBe('The CP clause 5.2 was revised');
    expect(within(correction()).queryByRole('button', { name: 'Start a correction' })).toBeNull();
    // The corrected record is listed, still in force (the correction is a draft): no "Superseded".
    expect(rowOf(RECORD_ID)).toBeTruthy();
    expect(screen.queryByText(/Superseded/)).toBeNull();
  });

  it('b: without approve: Start a correction disabled with the permission sentence; never called', async () => {
    PERMS.held = new Set();
    await renderPage();
    await settled();
    expect(startButton().disabled).toBe(true);
    expect(within(correction()).getByText(NO_APPROVE)).toBeTruthy();
    fireEvent.change(reasonBox(), { target: { value: 'a reason' } });
    expect(startButton().disabled).toBe(true);
    expect(within(correction()).getByText(NO_APPROVE)).toBeTruthy();
    fireEvent.click(startButton());
    expect(SVC.createCorrection).not.toHaveBeenCalled();
  });

  it('c: the question cancelled: not called; a refusal: the sentence on the page and the typed reason kept', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await renderPage();
    await settled();
    fireEvent.change(reasonBox(), { target: { value: 'typed reason' } });
    fireEvent.click(startButton());
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(SVC.createCorrection).not.toHaveBeenCalled();
    expect(reasonBox().value).toBe('typed reason');

    const refusal =
      `A correction of template '${TID}' version 2 was not created: '${RECORD_ID}_c3' (draft) is not approved yet; ` +
      'one open record per version: approve or delete it first.';
    SVC.createCorrection.mockRejectedValue(new Error(refusal));
    confirm.mockReturnValue(true);
    fireEvent.click(startButton());
    expect((await screen.findByTestId('action-error')).textContent).toBe(refusal);
    expect(SVC.createCorrection).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(SVC.listForTemplate).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(startButton().disabled).toBe(false));
    expect(reasonBox().value).toBe('typed reason');
    // 81D: read from the record of shown toasts. The screen can still hold test a's toast (it lasts 3 s of real time
    // and the toast list is shared by the whole file), which made this check fail on a fast PC.
    expect(shownToasts).not.toContain('Correction draft created.');
  });
});

// -- d-f. The Correction section of other records ----------------------------------------------

describe('80I3C d-f - the reason of a correction', () => {
  it.each([
    ['a draft', () => draftRecord()],
    ['a prepared record', () => preparedRecord()],
  ])('d: %s with correctionNo 1: no Correction region', async (_name, make) => {
    store.records = [make()];
    await renderPage();
    await draftSettled();
    expect(screen.queryByRole('region', { name: 'Correction' })).toBeNull();
    expect(screen.queryByLabelText(REASON_LABEL)).toBeNull();
  });

  it('e: a correction draft, approve held: corrects + reason; the box pre-filled; Save reason unchanged / blank / changed; the call', async () => {
    store.records = [approvedRecord(), draftRecord(AS_CORRECTION)];
    SVC.setCorrectionReason.mockImplementation(async (id: string, text: string) => {
      store.records = store.records.map((r) => (r.id === id ? { ...r, correctionReason: text.trim() } : r));
      return store.records.find((r) => r.id === id);
    });
    await renderPage();
    await draftSettled();
    expect(screen.getByText(`Verification ${CORRECTION_ID}`)).toBeTruthy();
    expect(within(correction()).getByTestId('correction-line').textContent).toBe(`Correction 1 of v2: corrects ${TID}_v2`);
    expect(within(correction()).getByTestId('correction-reason').textContent).toBe(`Reason: ${STORED_REASON}`);
    expect(reasonBox().value).toBe(STORED_REASON);
    expect(saveReasonButton().disabled).toBe(true);
    expect(within(correction()).getByText(REASON_UNCHANGED)).toBeTruthy();
    // Only spaces added: still unchanged.
    fireEvent.change(reasonBox(), { target: { value: `${STORED_REASON}  ` } });
    expect(saveReasonButton().disabled).toBe(true);
    expect(within(correction()).getByText(REASON_UNCHANGED)).toBeTruthy();
    fireEvent.change(reasonBox(), { target: { value: '' } });
    expect(saveReasonButton().disabled).toBe(true);
    expect(within(correction()).getByText(REASON_FIRST)).toBeTruthy();
    fireEvent.change(reasonBox(), { target: { value: 'The CP clause 5.3 was revised' } });
    expect(saveReasonButton().disabled).toBe(false);
    expect(within(correction()).queryByText(REASON_FIRST)).toBeNull();
    expect(within(correction()).queryByText(REASON_UNCHANGED)).toBeNull();
    // No Start a correction on a draft.
    expect(within(correction()).queryByRole('button', { name: 'Start a correction' })).toBeNull();

    fireEvent.click(saveReasonButton());
    await waitFor(() => expect(toasts()).toContain('Reason saved.'));
    expect(SVC.setCorrectionReason).toHaveBeenCalledTimes(1);
    expect(SVC.setCorrectionReason).toHaveBeenCalledWith(CORRECTION_ID, 'The CP clause 5.3 was revised', UID);
    await waitFor(() =>
      expect(within(correction()).getByTestId('correction-reason').textContent).toBe('Reason: The CP clause 5.3 was revised'),
    );
    expect(reasonBox().value).toBe('The CP clause 5.3 was revised');
    await waitFor(() => expect(saveReasonButton().disabled).toBe(true));
    expect(within(correction()).getByText(REASON_UNCHANGED)).toBeTruthy();
    expect(SVC.createCorrection).not.toHaveBeenCalled();
  });

  it('e: a correction draft, approve NOT held: the reason read only, the approver-only sentence, no Save reason', async () => {
    PERMS.held = new Set();
    store.records = [approvedRecord(), draftRecord(AS_CORRECTION)];
    await renderPage();
    await draftSettled();
    expect(within(correction()).getByTestId('correction-line').textContent).toBe(`Correction 1 of v2: corrects ${TID}_v2`);
    expect(within(correction()).getByTestId('correction-reason').textContent).toBe(`Reason: ${STORED_REASON}`);
    expect(within(correction()).getByText(REASON_APPROVER_ONLY)).toBeTruthy();
    expect(within(correction()).queryAllByRole('textbox')).toHaveLength(0);
    expect(within(correction()).queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryByRole('button', { name: 'Save reason' })).toBeNull();
    expect(SVC.setCorrectionReason).not.toHaveBeenCalled();
  });

  it.each([
    ['prepared', () => preparedRecord(AS_CORRECTION)],
    ['approved', () => approvedRecord(AS_CORRECTION)],
  ])('f: a %s correction: the reason read only and frozen; no Save reason', async (status, make) => {
    store.records = [approvedRecord(), make()];
    await renderPage();
    await settled();
    expect(within(correction()).getByTestId('correction-line').textContent).toBe(`Correction 1 of v2: corrects ${TID}_v2`);
    expect(within(correction()).getByTestId('correction-reason').textContent).toBe(`Reason: ${STORED_REASON}`);
    expect(within(correction()).getByText(REASON_FROZEN)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save reason' })).toBeNull();
    expect(within(correction()).queryByText(REASON_APPROVER_ONLY)).toBeNull();
    if (status === 'prepared') {
      expect(within(correction()).queryAllByRole('textbox')).toHaveLength(0);
      expect(within(correction()).queryByRole('button', { name: 'Start a correction' })).toBeNull();
    } else {
      // An approved correction may itself be corrected: the Start box is the only text box (empty).
      expect(within(correction()).getAllByRole('textbox')).toHaveLength(1);
      expect(reasonBox().value).toBe('');
      expect(startButton()).toBeTruthy();
    }
    expect(SVC.setCorrectionReason).not.toHaveBeenCalled();
  });
});

// -- g-i. The records table, the viewed record, the record section ----------------------------

describe('80I3C g-i - Superseded, Open, the record section', () => {
  it('g: _v2 approved + _v2_c2 approved: the _v2 row says "Superseded by _v2_c2"', async () => {
    store.records = [approvedRecord(), approvedRecord(AS_CORRECTION)];
    await renderPage();
    await settled();
    const row = rowOf(RECORD_ID);
    expect(within(row).getByText(`Superseded by ${CORRECTION_ID}`)).toBeTruthy();
    // The id and the note are separate cells; the id cell is exactly the id.
    expect(screen.getByText(RECORD_ID, { selector: 'td' }).textContent).toBe(RECORD_ID);
    expect(screen.getAllByText(/Superseded by/)).toHaveLength(1);
  });

  it('g: _v2 approved + _v2_c2 draft: no "Superseded" anywhere', async () => {
    store.records = [approvedRecord(), draftRecord(AS_CORRECTION)];
    await renderPage();
    await draftSettled();
    expect(rowOf(RECORD_ID)).toBeTruthy();
    expect(screen.queryByText(/Superseded/)).toBeNull();
  });

  it('h: Open an approved older row: the Viewed record read only (names, review, CP); only read buttons; Close removes it', async () => {
    store.records = [approvedRecord(), approvedRecord(AS_CORRECTION)];
    await renderPage();
    await settled();
    expect(screen.queryByRole('region', { name: 'Viewed record' })).toBeNull();
    fireEvent.click(within(rowOf(RECORD_ID)).getByRole('button', { name: 'Open' }));
    const viewed = viewedSection();
    expect(within(viewed).getByText(`${RECORD_ID} (read only)`)).toBeTruthy();
    expect(within(viewed).getByText(/^Prepared by: Pat Preparer, /)).toBeTruthy();
    expect(within(viewed).getByText(/^Approved by: Alex Approver, /)).toBeTruthy();
    const viewedReview = within(viewed).getByRole('region', { name: REVIEW });
    const viewedCp = within(viewed).getByRole('region', { name: CP_HEADING });
    await within(viewedReview).findAllByTestId('review-step');
    await within(viewedCp).findByTestId('cp-totals');
    expect(within(viewedReview).getByTestId('review-summary').textContent).toContain('Stored conclusion: NOT all agree');
    expect(within(viewedCp).getAllByTestId('cp-row')).toHaveLength(57);
    for (const b of within(viewed).queryAllByRole('button')) {
      expect(['View photo', 'Reload hand values', 'Close', 'Download report']).toContain(b.textContent);
    }
    expect(within(viewed).queryAllByRole('textbox')).toHaveLength(0);
    expect(within(viewed).queryAllByRole('radio')).toHaveLength(0);
    // The record section stays as it was; nothing was written.
    expectOnlyReadButtons();
    expect(SVC.createCorrection).not.toHaveBeenCalled();
    expect(SVC.setCorrectionReason).not.toHaveBeenCalled();
    expect(SVC.confirmFormula).not.toHaveBeenCalled();
    expect(SVC.approve).not.toHaveBeenCalled();
    expect(screen.queryAllByRole('status')).toHaveLength(0);

    fireEvent.click(within(viewed).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('region', { name: 'Viewed record' })).toBeNull();
  });

  it('h: a viewed correction shows what it corrects and its reason', async () => {
    store.records = [
      approvedRecord(),
      approvedRecord(AS_CORRECTION),
      approvedRecord({ id: `${TID}_v2_c3`, correctionNo: 3, supersedes: CORRECTION_ID, correctionReason: 'second', createdBy: 'appr1' }),
    ];
    await renderPage();
    await settled();
    expect(within(rowOf(RECORD_ID)).getByText(`Superseded by ${CORRECTION_ID}`)).toBeTruthy();
    expect(within(rowOf(CORRECTION_ID)).getByText(`Superseded by ${TID}_v2_c3`)).toBeTruthy();
    fireEvent.click(within(rowOf(CORRECTION_ID)).getByRole('button', { name: 'Open' }));
    const viewed = viewedSection();
    expect(within(viewed).getByTestId('correction-line').textContent).toBe(`Correction 1 of v2: corrects ${RECORD_ID}`);
    expect(within(viewed).getByTestId('correction-reason').textContent).toBe(`Reason: ${STORED_REASON}`);
    await within(within(viewed).getByRole('region', { name: REVIEW })).findAllByTestId('review-step');
    await within(within(viewed).getByRole('region', { name: CP_HEADING })).findByTestId('cp-totals');
  });

  it('h: draft and prepared rows have no Open; an approved row has one', async () => {
    store.records = [
      approvedRecord({ id: `${TID}_v1`, version: 1 }),
      preparedRecord({ id: `${TID}_v1_c2`, version: 1, correctionNo: 2, supersedes: `${TID}_v1`, correctionReason: 'r' }),
      approvedRecord(),
    ];
    await renderPage();
    await settled();
    expect(within(rowOf(`${TID}_v1`)).getByRole('button', { name: 'Open' })).toBeTruthy();
    expect(within(rowOf(`${TID}_v1_c2`)).queryByRole('button')).toBeNull();
    cleanup();
    store.records = [draftRecord({ id: `${TID}_v1`, version: 1 }), approvedRecord()];
    await renderPage();
    await settled();
    expect(within(rowOf(`${TID}_v1`)).queryByRole('button')).toBeNull();
  });

  it('i: an approved record with approve held: inside the record section only "View photo" / "Reload hand values"', async () => {
    await renderPage();
    await settled();
    expect(startButton()).toBeTruthy();
    expectOnlyReadButtons();
    expect(within(recordSection()).queryByLabelText(REASON_LABEL)).toBeNull();
    expect(within(recordSection()).queryByRole('region', { name: 'Correction' })).toBeNull();
    expect(screen.queryAllByRole('status')).toHaveLength(0);
  });
});
