/** @vitest-environment jsdom */
/**
 * phase80i3CpConfirmationSection.test.tsx
 *
 * Phase 80I3 Task 4 - the Template Verification page with the approver's
 * formula confirmation against the CP (TemplateVerificationCpConfirmation.tsx):
 * the rows, blindness (V52), a confirmation of a column, the V90 pre-fill, a
 * function's description (V51), "does not conform" (V54), a change with its
 * reason, a refusal, the read-only view without the permission, a prepared
 * and an approved record, a failed load, and no signature line in the section.
 *
 * The page is rendered in a MemoryRouter as phase80i2bPreparerSection.test.tsx
 * renders it (its mocks and helpers copied, not imported).
 * templateVerificationService is mocked with importOriginal (its constants are
 * real); getConfirmations and confirmFormula work on an in-memory store. The
 * records are built from the real Force Rev.3 fixture.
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
    position: 'Laboratory Manager' as string | undefined,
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
}));
vi.mock('../../services/templateVerificationService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/templateVerificationService')>()),
  templateVerificationService: SVC,
}));

const TPL = vi.hoisted(() => ({ getTemplateById: vi.fn(), getAllVersions: vi.fn() }));
vi.mock('../../services/recorderTemplateService', () => ({ recorderTemplateService: TPL }));
vi.mock('../../services/templateVerificationPhoto', () => ({ verificationPhotoUrl: vi.fn() }));

import { TemplateVerificationPage } from '../TemplateVerificationPage';
import { useToast } from '../../hooks/useToast';
import { MAX_VERIFICATION_TEXT_LENGTH } from '../../services/templateVerificationService';
import { FORCE_REV3_TEMPLATE } from '../../services/__tests__/fixtures/forceIso7500Rev3Template';
import { DEFAULT_TEMPLATE_RANGES } from '../../services/templateVerification/defaultRanges';
import { buildDraftContent, planFromSets } from '../../services/templateVerification/verificationRecord';
import { buildCalculationInventory, type CalculationInventory, type InventoryItem } from '../../services/templateVerification/calculationInventory';
import { isNumericStep } from '../../services/templateVerification/verificationEvidence';
import { CP_CONFIRMATION_TEXT, CP_TEXT_MAX_LENGTH } from '../../services/templateVerification/cpConfirmationModel';
import type { FormulaConfirmationInput, StoredTemplateRanges } from '../../services/templateVerificationService';
import type { CoverageReport } from '../../services/templateVerification/mockupGenerator';
import type { MockInputSet } from '../../services/templateVerification/mockupInputSet';
import type { SamplePlan } from '../../services/templateVerification/samplePlan';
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
const HEADING = 'Formula confirmation against the CP';
const MARK_NUMBER = '987654321.123';
const MARK_TEXT = 'APPVALUE_MARKER';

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

function evidenceOf(entryId: string): VerificationEvidence {
  const sha256 = 'AB'.repeat(32);
  return { path: `templateVerifications/${RECORD_ID}/evidence/${entryId}/${sha256}`, fileName: `${entryId}.png`, contentType: 'image/png', bytes: 10, sha256 };
}

/** Every step entered (step 1 with the marker number), each number step with its photo. */
function allEntries(): HandEntry[] {
  return plan.steps.map((step, index) => ({
    id: `s${step.stepNo}_1`,
    stepNo: step.stepNo,
    n: 1,
    kind: 'entry',
    valueText: index === 0 ? MARK_NUMBER : String(step.appValue),
    correctsEntryId: null,
    reason: null,
    enteredBy: 'prep1',
    enteredAt: AT,
    evidence: isNumericStep(step) ? evidenceOf(`s${step.stepNo}_1`) : null,
  }));
}

const storedRanges = (): StoredTemplateRanges => ({ templateId: TID, ranges: RANGES_KEYED, updatedAt: AT, updatedBy: 'appr1' });

let store: { records: TemplateVerification[]; entries: HandEntry[]; confirmations: CpConfirmation[]; pressed: number };

/** A stored confirmation, as getConfirmations returns it. */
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
const section = () => screen.getByRole('region', { name: HEADING });
/** Waits for the section's confirmations to be loaded. */
const loaded = async () => within(await screen.findByRole('region', { name: HEADING })).findByTestId('cp-totals');
const totals = () => within(section()).getByTestId('cp-totals').textContent;
const rows = () => within(section()).getAllByTestId('cp-row');
const indexOf = (key: string) => inventory.items.findIndex((item) => item.key === key);
const rowOf = (key: string) => rows()[indexOf(key)];
const box = (row: HTMLElement, title: string) => within(row).getByLabelText(title) as HTMLInputElement;
const confirmButton = (row: HTMLElement) => within(row).getByRole('button', { name: 'Confirm formula' }) as HTMLButtonElement;
const rowBlockers = (row: HTMLElement) =>
  Array.from(within(row).queryByTestId('cp-blockers')?.querySelectorAll('li') ?? []).map((li) => li.textContent);
const itemsOf = (kind: InventoryItem['kind']) => inventory.items.filter((item) => item.kind === kind);

/** 4m: the section never writes a signature line. */
function expectNoSignatureText(): void {
  const text = section().textContent ?? '';
  expect(text).not.toContain('Prepared by:');
  expect(text).not.toContain('Approved by:');
}

beforeEach(() => {
  PERMS.held = new Set([APPROVE]);
  store = { records: [], entries: [], confirmations: [], pressed: 0 };
  for (const fn of Object.values(SVC)) fn.mockReset();
  for (const fn of Object.values(TPL)) fn.mockReset();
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
  SVC.confirmFormula.mockImplementation(async (_id: string, itemKey: string, input: FormulaConfirmationInput, uid: string) => {
    const last = store.confirmations.filter((c) => c.itemKey === itemKey).reduce((top, c) => Math.max(top, c.n), 0);
    const n = last + 1;
    store.pressed += 1;
    const stored: CpConfirmation = {
      id: `${itemKey}_${n}`,
      itemKey,
      n,
      ...input,
      numberFormatJson: JSON.stringify(inventory.items.find((i) => i.key === itemKey)?.numberFormat ?? null),
      confirmedBy: uid,
      confirmedAt: new Date(Date.UTC(2026, 10, 22, 6, store.pressed)),
    };
    store.confirmations.push(stored);
    return { ...stored };
  });
});

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await new Promise((r) => setTimeout(r, 10));
});

// -- a, b. The rows; blind ---------------------------------------------------------------------

describe('80I3 4a-4b - the rows; blind', () => {
  it('the screen limit is the service limit', () => {
    expect(CP_TEXT_MAX_LENGTH).toBe(MAX_VERIFICATION_TEXT_LENGTH);
  });

  it('a: a draft whose sets are not locked: 57 rows and "0 / 57 formulas confirmed"', async () => {
    store.records = [draftRecord()];
    await renderPage();
    await loaded();
    expect(rows()).toHaveLength(57);
    expect(inventory.items).toHaveLength(57);
    expect(totals()).toBe('0 / 57 formulas confirmed');
    expect(within(section()).getByRole('heading', { name: HEADING })).toBeTruthy();
    expect(rows().map((row) => within(row).getByTestId('cp-formula').textContent)).toEqual(
      inventory.items.map((item) => (item.kind === 'function' ? `${item.label}(${item.params.join(', ')})\n${item.readable}` : item.readable)),
    );
    // Every unconfirmed row has its form; there is no "confirm all".
    expect(within(section()).getAllByRole('button', { name: 'Confirm formula' })).toHaveLength(57);
    const names = within(section()).getAllByRole('button').map((b) => b.textContent ?? '');
    expect(names.every((name) => name === 'Confirm formula' || name === 'Save CP code')).toBe(true);
    expect(within(section()).queryByText(/confirm all/i)).toBeNull();
    expectNoSignatureText();
  });

  it('b: a locked, sample-confirmed draft with markers in planJson, generatedReportJson, conclusionJson and the entries: none in the section; the section never calls getEntries', async () => {
    const markedPlan = JSON.stringify({ ...plan, markerNumber: Number(MARK_NUMBER), markerText: MARK_TEXT });
    const markedReport = JSON.stringify({ ...JSON.parse(content.generatedReportJson), markerNumber: Number(MARK_NUMBER), markerText: MARK_TEXT });
    store.records = [
      confirmedRecord({
        planJson: markedPlan,
        generatedReportJson: markedReport,
        conclusionJson: JSON.stringify({ markerNumber: Number(MARK_NUMBER), markerText: MARK_TEXT }),
      }),
    ];
    store.entries = allEntries();
    // Who calls: each call's stack names the calling component file.
    const entryCallers: string[] = [];
    const confirmationCallers: string[] = [];
    SVC.getEntries.mockImplementation(async () => {
      entryCallers.push(new Error().stack ?? '');
      return store.entries.map((e) => ({ ...e }));
    });
    const listed = SVC.getConfirmations.getMockImplementation()!;
    SVC.getConfirmations.mockImplementation(async (id: string) => {
      confirmationCallers.push(new Error().stack ?? '');
      return listed(id);
    });
    store.confirmations = [storedConfirmation(itemsOf('column')[0].key, 1, { note: 'checked' })];
    await renderPage();
    await loaded();
    await waitFor(() => expect(SVC.getEntries).toHaveBeenCalled());
    expect(rows()).toHaveLength(57);

    const own = section();
    const text = own.textContent ?? '';
    const values = Array.from(own.querySelectorAll('input')).map((input) => input.value);
    for (const marker of [MARK_NUMBER, MARK_TEXT]) {
      expect(text).not.toContain(marker);
      for (const value of values) expect(value).not.toContain(marker);
    }
    // No app value of 8 or more characters in the section (as 80I1 3g checks the page).
    const long = plan.steps.filter((step) => String(step.appValue).length >= 8);
    expect(long.length).toBeGreaterThan(0);
    for (const step of long) expect(text.includes(String(step.appValue)), `step ${step.stepNo}`).toBe(false);

    // The stack method sees the section's own calls ...
    expect(confirmationCallers.length).toBeGreaterThan(0);
    expect(confirmationCallers.every((stack) => stack.includes('TemplateVerificationCpConfirmation'))).toBe(true);
    // ... and every getEntries call comes from elsewhere (the hand-entry section).
    expect(entryCallers.length).toBeGreaterThan(0);
    expect(entryCallers.some((stack) => stack.includes('TemplateVerificationCpConfirmation'))).toBe(false);
    expect(entryCallers.every((stack) => stack.includes('TemplateVerificationHandEntry'))).toBe(true);
    expectNoSignatureText();
  });
});

// -- c, d, e, f. Confirm ------------------------------------------------------------------------

describe('80I3 4c-4f - confirm a formula', () => {
  it('c + d: a column: the call, the row, the totals; V90: untouched clause boxes show its clause, a typed box keeps its text', async () => {
    store.records = [draftRecord()];
    await renderPage();
    await loaded();
    const [column, other] = itemsOf('column');
    // d: a box the user typed in before c.
    fireEvent.change(box(rowOf(other.key), 'CP clause'), { target: { value: 'Own clause' } });

    const row = rowOf(column.key);
    expect(box(row, 'CP clause').value).toBe('');
    expect(confirmButton(row).disabled).toBe(true);
    expect(rowBlockers(row)).toEqual([CP_CONFIRMATION_TEXT.conformsNotChosen, CP_CONFIRMATION_TEXT.clauseBlank]);
    fireEvent.click(within(row).getByLabelText('Conforms to the CP'));
    fireEvent.change(box(row, 'CP clause'), { target: { value: '  CP 7.2.1  ' } });
    // Counted after trimming, as confirmFormula counts.
    expect(within(row).getByText('8 of 300 characters')).toBeTruthy();
    expect(confirmButton(row).disabled).toBe(false);
    fireEvent.click(confirmButton(row));

    await waitFor(() => expect(toasts()).toContain(`Formula '${column.label}' confirmed.`));
    expect(SVC.confirmFormula).toHaveBeenCalledTimes(1);
    expect(SVC.confirmFormula).toHaveBeenCalledWith(
      RECORD_ID,
      column.key,
      { conforms: true, cpClause: 'CP 7.2.1', description: null, note: null, reason: null },
      UID,
    );
    await waitFor(() => expect(totals()).toBe('1 / 57 formulas confirmed'));
    const done = rowOf(column.key);
    const latest = within(done).getByTestId('cp-latest');
    expect(within(latest).getByText('Conforms to the CP')).toBeTruthy();
    expect(within(latest).getByText('CP clause: CP 7.2.1')).toBeTruthy();
    expect(within(latest).getByText(/^Confirmed by Alex Approver on /)).toBeTruthy();
    expect(within(done).queryByRole('button', { name: 'Confirm formula' })).toBeNull();
    expect(within(done).getByRole('button', { name: 'Change confirmation' })).toBeTruthy();

    // d (V90): every untouched CP clause box shows c's clause; the typed one keeps its text.
    expect(box(rowOf(other.key), 'CP clause').value).toBe('Own clause');
    const untouched = inventory.items.filter((item) => item.key !== column.key && item.key !== other.key);
    expect(untouched).toHaveLength(55);
    for (const item of untouched) expect(box(rowOf(item.key), 'CP clause').value, item.key).toBe('CP 7.2.1');
    expectNoSignatureText();
  });

  it('e: a function: disabled with the description reason until a description is typed; the call carries it trimmed', async () => {
    store.records = [draftRecord()];
    await renderPage();
    await loaded();
    const fn = itemsOf('function')[0];
    const row = rowOf(fn.key);
    expect(within(row).getByText('Function')).toBeTruthy();
    expect(within(row).getByText('What the function does')).toBeTruthy();
    fireEvent.click(within(row).getByLabelText('Conforms to the CP'));
    fireEvent.change(box(row, 'CP clause'), { target: { value: 'CP 8.1' } });
    expect(confirmButton(row).disabled).toBe(true);
    expect(rowBlockers(row)).toEqual([CP_CONFIRMATION_TEXT.descriptionBlank]);
    fireEvent.change(box(row, 'Description'), { target: { value: '  Interpolates the calibration table  ' } });
    expect(confirmButton(row).disabled).toBe(false);
    expect(within(row).queryByTestId('cp-blockers')).toBeNull();
    fireEvent.click(confirmButton(row));
    await waitFor(() => expect(SVC.confirmFormula).toHaveBeenCalledTimes(1));
    expect(SVC.confirmFormula.mock.calls[0][2]).toEqual({
      conforms: true,
      cpClause: 'CP 8.1',
      description: 'Interpolates the calibration table',
      note: null,
      reason: null,
    });
    await waitFor(() => expect(within(rowOf(fn.key)).getByText('Description: Interpolates the calibration table')).toBeTruthy());
    expectNoSignatureText();
  });

  it('f: "Does not conform": the row says so in red and the totals add the count', async () => {
    store.records = [draftRecord()];
    await renderPage();
    await loaded();
    const summary = itemsOf('summary')[0];
    const row = rowOf(summary.key);
    fireEvent.click(within(row).getByLabelText('Does not conform'));
    fireEvent.change(box(row, 'CP clause'), { target: { value: 'CP 9.4' } });
    fireEvent.change(box(row, 'Note (optional)'), { target: { value: '  The CP rounds to 2 decimals  ' } });
    fireEvent.click(confirmButton(row));
    await waitFor(() => expect(totals()).toBe('1 / 57 formulas confirmed · 1 do not conform to the CP'));
    expect(SVC.confirmFormula.mock.calls[0][2]).toEqual({
      conforms: false,
      cpClause: 'CP 9.4',
      description: null,
      note: 'The CP rounds to 2 decimals',
      reason: null,
    });
    const done = rowOf(summary.key);
    expect(within(within(done).getByTestId('cp-latest')).getByText('Does not conform to the CP')).toBeTruthy();
    expect(within(done).getByText('Note: The CP rounds to 2 decimals')).toBeTruthy();
    expect(done.className).toContain('bg-red-50');
    expectNoSignatureText();
  });
});

// -- g, h. Change; refusal --------------------------------------------------------------------

describe('80I3 4g-4h - change a confirmation; a refusal', () => {
  it('g: Change confirmation: the Reason box; disabled until a reason; the call carries it; then the new latest and the earlier one "(replaced)"', async () => {
    const column = itemsOf('column')[0];
    store.records = [draftRecord()];
    store.confirmations = [storedConfirmation(column.key, 1, { cpClause: 'CP 5.1' })];
    await renderPage();
    await loaded();
    expect(totals()).toBe('1 / 57 formulas confirmed');
    let row = rowOf(column.key);
    expect(within(row).queryByLabelText('Reason')).toBeNull();

    // Cancel closes the form and drops its typed text.
    fireEvent.click(within(row).getByRole('button', { name: 'Change confirmation' }));
    fireEvent.change(box(row, 'Reason'), { target: { value: 'typed then cancelled' } });
    fireEvent.click(within(row).getByRole('button', { name: 'Cancel' }));
    expect(within(row).queryByLabelText('Reason')).toBeNull();
    fireEvent.click(within(row).getByRole('button', { name: 'Change confirmation' }));
    expect(box(row, 'Reason').value).toBe('');

    fireEvent.click(within(row).getByLabelText('Conforms to the CP'));
    expect(box(row, 'CP clause').value).toBe('CP 5.1');
    fireEvent.change(box(row, 'CP clause'), { target: { value: 'CP 5.2' } });
    expect(confirmButton(row).disabled).toBe(true);
    expect(rowBlockers(row)).toEqual([CP_CONFIRMATION_TEXT.reasonBlank]);
    fireEvent.change(box(row, 'Reason'), { target: { value: '  The CP clause was renumbered  ' } });
    expect(confirmButton(row).disabled).toBe(false);
    fireEvent.click(confirmButton(row));
    await waitFor(() => expect(SVC.confirmFormula).toHaveBeenCalledTimes(1));
    expect(SVC.confirmFormula.mock.calls[0]).toEqual([
      RECORD_ID,
      column.key,
      { conforms: true, cpClause: 'CP 5.2', description: null, note: null, reason: 'The CP clause was renumbered' },
      UID,
    ]);
    await waitFor(() => expect(within(rowOf(column.key)).getByTestId('cp-history')).toBeTruthy());
    row = rowOf(column.key);
    const latest = within(row).getByTestId('cp-latest');
    expect(within(latest).getByText('CP clause: CP 5.2')).toBeTruthy();
    expect(within(latest).getByText('Reason: The CP clause was renumbered')).toBeTruthy();
    const history = within(row).getByTestId('cp-history');
    expect(within(history).getByText('(replaced) Conforms to the CP')).toBeTruthy();
    expect(within(history).getByText('CP clause: CP 5.1')).toBeTruthy();
    expect(within(row).queryByLabelText('Reason')).toBeNull();
    expect(totals()).toBe('1 / 57 formulas confirmed');
    expectNoSignatureText();
  });

  it('h: a refusal: the message (toast and section), confirmations reloaded, every typed text kept', async () => {
    const sentence = `Template verification '${RECORD_ID}' cannot take a confirmation of formula 'x': it is approved. Nothing was written.`;
    SVC.confirmFormula.mockRejectedValue(new Error(sentence));
    store.records = [draftRecord()];
    await renderPage();
    await loaded();
    const fn = itemsOf('function')[0];
    const row = rowOf(fn.key);
    fireEvent.click(within(row).getByLabelText('Conforms to the CP'));
    fireEvent.change(box(row, 'CP clause'), { target: { value: 'CP 8.1' } });
    fireEvent.change(box(row, 'Description'), { target: { value: 'Interpolates' } });
    fireEvent.change(box(row, 'Note (optional)'), { target: { value: 'See annex' } });
    const loads = SVC.getConfirmations.mock.calls.length;
    fireEvent.click(confirmButton(row));
    await waitFor(() => expect(toasts()).toContain(sentence));
    expect((await within(section()).findByTestId('cp-refusal')).textContent).toBe(sentence);
    await waitFor(() => expect(SVC.getConfirmations.mock.calls.length).toBe(loads + 1));
    await waitFor(() => expect(confirmButton(rowOf(fn.key)).disabled).toBe(false));
    const after = rowOf(fn.key);
    expect(box(after, 'CP clause').value).toBe('CP 8.1');
    expect(box(after, 'Description').value).toBe('Interpolates');
    expect(box(after, 'Note (optional)').value).toBe('See annex');
    expect((within(after).getByLabelText('Conforms to the CP') as HTMLInputElement).checked).toBe(true);
    expect(totals()).toBe('0 / 57 formulas confirmed');
    expectNoSignatureText();
  });
});

// -- i, j, k, l. Read only; prepared; approved; failed load --------------------------------------

describe('80I3 4i-4l - read only, prepared, approved, a failed load', () => {
  it('i: without the approve permission: one permission sentence; no radio, box or Confirm formula; rows and a confirmation still shown', async () => {
    PERMS.held = new Set();
    const column = itemsOf('column')[0];
    store.records = [draftRecord()];
    store.confirmations = [storedConfirmation(column.key, 1, { cpClause: 'CP 5.1' })];
    await renderPage();
    await loaded();
    expect(screen.getAllByText(CP_CONFIRMATION_TEXT.noPermission)).toHaveLength(1);
    expect(within(section()).getAllByText(CP_CONFIRMATION_TEXT.noPermission)).toHaveLength(1);
    expect(within(section()).queryAllByRole('radio')).toHaveLength(0);
    expect(within(section()).queryAllByRole('textbox')).toHaveLength(0);
    expect(section().querySelectorAll('input')).toHaveLength(0);
    expect(within(section()).queryAllByRole('button')).toHaveLength(0);
    expect(rows()).toHaveLength(57);
    const row = rowOf(column.key);
    expect(within(row).getByText('CP clause: CP 5.1')).toBeTruthy();
    expect(within(row).getByText(/^Confirmed by Alex Approver on /)).toBeTruthy();
    expectNoSignatureText();
  });

  it('j: a prepared record: the section after the "Prepared by" line, with forms', async () => {
    const column = itemsOf('column')[0];
    store.records = [confirmedRecord({ status: 'prepared', preparedSignature: signature('prep1', 'Pat Preparer', '2026-11-21T06:00:00.000Z') })];
    store.confirmations = [storedConfirmation(column.key, 1)];
    await renderPage();
    await loaded();
    const record = screen.getByRole('region', { name: 'Verification record' });
    const prepared = within(record).getByText(/^Prepared by: Pat Preparer, /);
    expect(record.contains(section())).toBe(true);
    expect(prepared.compareDocumentPosition(section()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(section()).getAllByRole('button', { name: 'Confirm formula' })).toHaveLength(56);
    expect(within(rowOf(column.key)).getByRole('button', { name: 'Change confirmation' })).toBeTruthy();
    expect(within(section()).getAllByRole('radio')).toHaveLength(112);
    expectNoSignatureText();
  });

  it('k: an approved record: the section read only', async () => {
    store.records = [
      confirmedRecord({
        status: 'approved',
        preparedSignature: signature('prep1', 'Pat Preparer', '2026-11-21T06:00:00.000Z'),
        approvedSignature: signature('appr1', 'Alex Approver', '2026-11-21T07:00:00.000Z'),
      }),
    ];
    await renderPage();
    expect(screen.getByText(/^Approved by: Alex Approver, /)).toBeTruthy();
    await loaded();
    expect(rows()).toHaveLength(57);
    expect(SVC.getConfirmations).toHaveBeenCalled();
    expect(within(section()).queryAllByRole('radio')).toHaveLength(0);
    expect(within(section()).queryAllByRole('textbox')).toHaveLength(0);
    expect(within(section()).queryByRole('button', { name: 'Confirm formula' })).toBeNull();
    expect(within(section()).queryByRole('button', { name: 'Change confirmation' })).toBeNull();
    expect(within(section()).queryByText(CP_CONFIRMATION_TEXT.noPermission)).toBeNull();
  });

  it('l: getConfirmations fails: the red sentence in the section and Reload confirmations; the page still works; Reload loads again', async () => {
    const listed = SVC.getConfirmations.getMockImplementation()!;
    SVC.getConfirmations.mockImplementationOnce(async () => {
      throw new Error('Missing or insufficient permissions.');
    });
    store.records = [draftRecord()];
    await renderPage();
    const own = await screen.findByRole('region', { name: HEADING });
    expect(await within(own).findByText('The confirmations could not be loaded: Missing or insufficient permissions.')).toBeTruthy();
    expect(within(own).queryAllByTestId('cp-row')).toHaveLength(0);
    expect(screen.getByText(`Verification ${RECORD_ID}`)).toBeTruthy();
    expect(screen.queryByTestId('action-error')).toBeNull();
    SVC.getConfirmations.mockImplementation(listed);
    fireEvent.click(within(own).getByRole('button', { name: 'Reload confirmations' }));
    await waitFor(() => expect(SVC.getConfirmations).toHaveBeenCalledTimes(2));
    expect(await within(section()).findByTestId('cp-totals')).toBeTruthy();
    expect(totals()).toBe('0 / 57 formulas confirmed');
    expect(within(section()).queryByText(/could not be loaded/)).toBeNull();
    expect(within(section()).queryByRole('button', { name: 'Reload confirmations' })).toBeNull();
    expectNoSignatureText();
  });
});
