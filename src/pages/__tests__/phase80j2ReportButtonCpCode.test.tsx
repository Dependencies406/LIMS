/** @vitest-environment jsdom */
/**
 * phase80j2ReportButtonCpCode.test.tsx
 *
 * Phase 80J2 Task 7d - the Template Verification page's "Download report"
 * button (owner rulings V106, V108, V118, V119) and the CP code box of the CP
 * confirmation section (V116, V117).
 *
 * The mocks, records and helpers are copied from phase80i3cCorrection.test.tsx
 * :15-380 (not imported), with `setCpCode` added to the service mock and
 * verificationReportDownload mocked (downloadVerificationReport is a vi.fn).
 * The records are built from the real Force Rev.3 fixture.
 */

import React from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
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
  // 80J2
  setCpCode: vi.fn(),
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

// -- 80J2 additions -----------------------------------------------------------------------

const DL = vi.hoisted(() => ({ downloadVerificationReport: vi.fn() }));
vi.mock('../../services/verificationReportDownload', () => DL);

import { REVIEW_TEXT } from '../../services/templateVerification/reviewModel';
import { CP_CODE_TEXT } from '../../services/templateVerification/cpCodeModel';
import { editableLeaves } from '../../services/templateVerification/verificationScreenModel';

const PREPARE = 'templateVerification.prepare';
const APPROVAL = 'Approval';
const CP_CODE = 'SCS-CP-01 Issue 3';
const NUMBER_PATH = 'directions.T.rows.0.M_U1';

const cpSection = () => screen.getByRole('region', { name: CP_HEADING });
const approval = () => screen.getByRole('region', { name: APPROVAL });
const downloadIn = (region: HTMLElement) => within(region).getByRole('button', { name: 'Download report' }) as HTMLButtonElement;
const codeBox = () => within(cpSection()).getByLabelText(CP_CODE_TEXT.label) as HTMLInputElement;
const saveCodeButton = () => within(cpSection()).getByRole('button', { name: 'Save CP code' }) as HTMLButtonElement;
const codeBlockers = () =>
  Array.from(within(cpSection()).queryByTestId('cp-code-blockers')?.querySelectorAll('li') ?? []).map((li) => li.textContent);
const approveButton = () => within(approval()).getByRole('button', { name: 'Approve' }) as HTMLButtonElement;
const approveBlockers = () =>
  Array.from(within(approval()).queryByTestId('approve-blockers')?.querySelectorAll('li') ?? []).map((li) => li.textContent);

beforeEach(() => {
  PERMS.held = new Set([APPROVE]);
  AUTH.currentUser.uid = UID;
  AUTH.currentUser.position = 'Laboratory manager';
  store = { records: [approvedRecord({ cpCode: 'SCS-CP-01' })], entries: agreeingEntries(), confirmations: allConfirmed() };
  for (const fn of Object.values(SVC)) fn.mockReset();
  for (const fn of Object.values(TPL)) fn.mockReset();
  PHOTO.verificationPhotoUrl.mockReset();
  DL.downloadVerificationReport.mockReset();
  DL.downloadVerificationReport.mockImplementation(async (record: TemplateVerification) => ({
    fileName: `${record.id}_verification-report.html`,
    logoMissing: false,
  }));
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
  SVC.setCpCode.mockImplementation(async (id: string, text: string) => {
    store.records = store.records.map((r) => (r.id === id ? { ...r, cpCode: text.trim() } : r));
    return store.records.find((r) => r.id === id);
  });
});

afterEach(() => cleanup());

// -- P1 ---------------------------------------------------------------------------------

describe('80J2 P1 - "Download report" on the record, at every status, for every signed-in user', () => {
  const cases: Array<[string, () => TemplateVerification, () => Promise<void>]> = [
    ['draft', () => draftRecord(), draftSettled],
    ['prepared', () => preparedRecord(), settled],
    ['approved', () => approvedRecord({ cpCode: 'SCS-CP-01' }), settled],
  ];
  for (const [status, make, wait] of cases) {
    for (const held of [[APPROVE, PREPARE], []] as string[][]) {
      it(`${status}, ${held.length === 0 ? 'no permission' : 'prepare + approve'}: in the record section; a click calls it once with the record and a function`, async () => {
        PERMS.held = new Set(held);
        store.records = [make()];
        await renderPage();
        await wait();
        const button = downloadIn(recordSection());
        expect(button.disabled).toBe(false);
        fireEvent.click(button);
        await waitFor(() => expect(DL.downloadVerificationReport).toHaveBeenCalledTimes(1));
        const call = DL.downloadVerificationReport.mock.calls[0];
        expect(call).toHaveLength(2);
        expect(call[0]).toMatchObject({ id: RECORD_ID, status });
        expect(typeof call[1]).toBe('function');
        expect(call[1]('prep1')).toBe('Pat Preparer');
        await waitFor(() => expect(toasts()).toContain(`Report ${RECORD_ID}_verification-report.html downloaded.`));
        expect(screen.queryByRole('status')).toBeNull();
        expect(screen.queryByTestId('action-error')).toBeNull();
        expect(screen.queryByTestId('report-note')).toBeNull();
      });
    }
  }
});

// -- P2 ---------------------------------------------------------------------------------

describe('80J2 P2 - the viewed older approved record', () => {
  it('"Download report" inside "Viewed record"; called with the viewed record', async () => {
    store.records = [approvedRecord({ cpCode: 'SCS-CP-01' }), approvedRecord({ ...AS_CORRECTION, cpCode: 'SCS-CP-02' })];
    await renderPage();
    await settled();
    fireEvent.click(within(rowOf(RECORD_ID)).getByRole('button', { name: 'Open' }));
    const viewed = viewedSection();
    const names = within(viewed).queryAllByRole('button').map((b) => b.textContent);
    expect(names.indexOf('Download report')).toBeLessThan(names.indexOf('Close'));
    fireEvent.click(downloadIn(viewed));
    await waitFor(() => expect(DL.downloadVerificationReport).toHaveBeenCalledTimes(1));
    expect(DL.downloadVerificationReport.mock.calls[0][0]).toMatchObject({ id: RECORD_ID, status: 'approved', cpCode: 'SCS-CP-01' });
    // The record section's button names the current record (the correction).
    fireEvent.click(downloadIn(recordSection()));
    await waitFor(() => expect(DL.downloadVerificationReport).toHaveBeenCalledTimes(2));
    expect(DL.downloadVerificationReport.mock.calls[1][0]).toMatchObject({ id: CORRECTION_ID });
  });
});

// -- P3 ---------------------------------------------------------------------------------

describe('80J2 P3 - while the report is made', () => {
  it('every button but the back button is disabled and the status line shows; an unsaved set edit stays and the page is not reloaded', async () => {
    PERMS.held = new Set([PREPARE]);
    store.records = [draftRecord()];
    store.confirmations = [];
    let finish: (value: { fileName: string; logoMissing: boolean }) => void = () => undefined;
    DL.downloadVerificationReport.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    await renderPage();
    await draftSettled();

    const sets = JSON.parse(content.setsJson) as MockInputSet[];
    const leaf = editableLeaves(snapshot, sets[0]).find((candidate) => candidate.path === NUMBER_PATH)!;
    const label = `${sets[0].setId}: ${leaf.where}`;
    const newValue = String((leaf.value as number) + 1);
    fireEvent.change(screen.getByLabelText(label), { target: { value: newValue } });
    expect(screen.getByText('1 unsaved edit')).toBeTruthy();
    const listed = SVC.listForTemplate.mock.calls.length;

    fireEvent.click(downloadIn(recordSection()));
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('Building the report...');
    await waitFor(() => expect(DL.downloadVerificationReport).toHaveBeenCalledTimes(1));
    for (const b of screen.getAllByRole('button')) {
      if (b.textContent === '← Template Verification') expect((b as HTMLButtonElement).disabled).toBe(false);
      else expect([b.textContent, (b as HTMLButtonElement).disabled]).toEqual([b.textContent, true]);
    }

    finish({ fileName: `${RECORD_ID}_verification-report.html`, logoMissing: false });
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect((screen.getByLabelText(label) as HTMLInputElement).value).toBe(newValue);
    expect(screen.getByText('1 unsaved edit')).toBeTruthy();
    expect(SVC.listForTemplate.mock.calls.length).toBe(listed);
    expect(downloadIn(recordSection()).disabled).toBe(false);
  });
});

// -- P4 ---------------------------------------------------------------------------------

describe('80J2 P4 - a failure and a missing logo (V119)', () => {
  it('a failure: the red action error holds the reason; no note; a toast', async () => {
    DL.downloadVerificationReport.mockRejectedValue(new Error('Missing or insufficient permissions.'));
    await renderPage();
    await settled();
    fireEvent.click(downloadIn(recordSection()));
    const error = await screen.findByTestId('action-error');
    expect(error.textContent).toBe('The report could not be made: Missing or insufficient permissions.');
    expect(screen.queryByTestId('report-note')).toBeNull();
    expect(toasts()).toContain('The report could not be made: Missing or insufficient permissions.');
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  });

  it('logoMissing: the amber note; no error; the toast names the file; the next click clears the note first', async () => {
    DL.downloadVerificationReport.mockResolvedValueOnce({ fileName: 'x_verification-report.html', logoMissing: true });
    await renderPage();
    await settled();
    fireEvent.click(downloadIn(recordSection()));
    const note = await screen.findByTestId('report-note');
    expect(note.textContent).toBe('The company logo could not be downloaded; the report was made without it.');
    expect(note.className).toContain('text-amber-800');
    expect(screen.queryByTestId('action-error')).toBeNull();
    expect(toasts()).toContain('Report x_verification-report.html downloaded.');

    fireEvent.click(downloadIn(recordSection()));
    await waitFor(() => expect(DL.downloadVerificationReport).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByTestId('report-note')).toBeNull());
  });
});

// -- P5 ---------------------------------------------------------------------------------

describe('80J2 P5 - the CP code box with APPROVE (V116)', () => {
  const cases: Array<[string, () => TemplateVerification, () => Promise<void>]> = [
    ['draft', () => draftRecord(), draftSettled],
    ['prepared', () => preparedRecord(), settled],
  ];
  for (const [status, make, wait] of cases) {
    it(`${status}: the box and "Save CP code"; blank -> disabled with the reason; typed -> setCpCode, then the page reloads`, async () => {
      store.records = [make()];
      await renderPage();
      await wait();
      expect(within(cpSection()).getByTestId('cp-code-line').textContent).toBe('CP code and issue: not saved yet');
      expect(codeBox().value).toBe('');
      expect(within(cpSection()).getByText(CP_CODE_TEXT.hint)).toBeTruthy();
      expect(saveCodeButton().disabled).toBe(true);
      expect(codeBlockers()).toEqual([CP_CODE_TEXT.blank]);

      fireEvent.change(codeBox(), { target: { value: `  ${CP_CODE} ` } });
      expect(codeBlockers()).toEqual([]);
      expect(saveCodeButton().disabled).toBe(false);
      const listed = SVC.listForTemplate.mock.calls.length;
      fireEvent.click(saveCodeButton());
      await waitFor(() => expect(SVC.setCpCode).toHaveBeenCalledTimes(1));
      expect(SVC.setCpCode).toHaveBeenCalledWith(RECORD_ID, `  ${CP_CODE} `, UID);
      await waitFor(() => expect(SVC.listForTemplate.mock.calls.length).toBeGreaterThan(listed));
      await waitFor(() => expect(within(cpSection()).getByTestId('cp-code-line').textContent).toBe(`CP code and issue: ${CP_CODE}`));
      expect(codeBox().value).toBe(CP_CODE);
      expect(codeBlockers()).toEqual([CP_CODE_TEXT.unchanged]);
      expect(saveCodeButton().disabled).toBe(true);
      expect(toasts()).toContain(CP_CODE_TEXT.saved);
      expect(within(cpSection()).queryByTestId('cp-refusal')).toBeNull();
    });
  }

  it('a refusal keeps the typed text and shows the red refusal; the page is not reloaded', async () => {
    store.records = [preparedRecord()];
    const refusal = `Template verification '${RECORD_ID}' cannot take the CP code: it is approved. Nothing was written.`;
    SVC.setCpCode.mockRejectedValue(new Error(refusal));
    await renderPage();
    await settled();
    fireEvent.change(codeBox(), { target: { value: 'SCS-CP-07' } });
    const listed = SVC.listForTemplate.mock.calls.length;
    fireEvent.click(saveCodeButton());
    const shown = await within(cpSection()).findByTestId('cp-refusal');
    expect(shown.textContent).toBe(refusal);
    expect(toasts()).toContain(refusal);
    expect(codeBox().value).toBe('SCS-CP-07');
    await waitFor(() => expect(saveCodeButton().disabled).toBe(false));
    expect(SVC.listForTemplate.mock.calls.length).toBe(listed);
  });
});

// -- P6 ---------------------------------------------------------------------------------

describe('80J2 P6 - the line only', () => {
  it('without APPROVE (draft and prepared): the line, no text box, no "Save CP code"', async () => {
    for (const [make, wait] of [
      [() => draftRecord({ cpCode: CP_CODE }), draftSettled],
      [() => preparedRecord(), settled],
    ] as Array<[() => TemplateVerification, () => Promise<void>]>) {
      PERMS.held = new Set([PREPARE]);
      store.records = [make()];
      await renderPage();
      await wait();
      const line = within(cpSection()).getByTestId('cp-code-line').textContent;
      expect([`CP code and issue: ${CP_CODE}`, 'CP code and issue: not saved yet']).toContain(line);
      expect(within(cpSection()).queryByLabelText(CP_CODE_TEXT.label)).toBeNull();
      expect(within(cpSection()).queryByRole('button', { name: 'Save CP code' })).toBeNull();
      expect(within(cpSection()).queryByTestId('cp-code-blockers')).toBeNull();
      cleanup();
    }
  });

  it('an approved record with APPROVE: the line only', async () => {
    store.records = [approvedRecord({ cpCode: CP_CODE })];
    await renderPage();
    await settled();
    expect(within(cpSection()).getByTestId('cp-code-line').textContent).toBe(`CP code and issue: ${CP_CODE}`);
    expect(within(cpSection()).queryByLabelText(CP_CODE_TEXT.label)).toBeNull();
    expect(within(cpSection()).queryByRole('button', { name: 'Save CP code' })).toBeNull();
  });

  it('a record stored before 80J2 (no cpCode field): "not saved yet"', async () => {
    const old = approvedRecord();
    delete (old as Partial<TemplateVerification>).cpCode;
    store.records = [old];
    await renderPage();
    await settled();
    expect(within(cpSection()).getByTestId('cp-code-line').textContent).toBe('CP code and issue: not saved yet');
  });
});

// -- P7 ---------------------------------------------------------------------------------

describe('80J2 P7 - Approve needs the CP code (V117)', () => {
  it('a prepared record meeting everything else: without a CP code Approve is disabled with noCpCode; with one, no blockers', async () => {
    store.records = [preparedRecord()];
    await renderPage();
    await settled();
    await waitFor(() => expect(approveBlockers()).toEqual([REVIEW_TEXT.noCpCode]));
    expect(approveButton().disabled).toBe(true);
    cleanup();

    store.records = [preparedRecord({ cpCode: 'SCS-CP-01' })];
    await renderPage();
    await settled();
    await waitFor(() => expect(approveButton().disabled).toBe(false));
    expect(within(approval()).queryByTestId('approve-blockers')).toBeNull();
  });

  it('saving the CP code on the page clears the blocker', async () => {
    store.records = [preparedRecord()];
    await renderPage();
    await settled();
    await waitFor(() => expect(approveBlockers()).toEqual([REVIEW_TEXT.noCpCode]));
    fireEvent.change(codeBox(), { target: { value: CP_CODE } });
    fireEvent.click(saveCodeButton());
    await waitFor(() => expect(approveButton().disabled).toBe(false));
    expect(within(approval()).queryByTestId('approve-blockers')).toBeNull();
  });
});
