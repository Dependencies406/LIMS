/** @vitest-environment jsdom */
/**
 * phase80i1TemplateVerificationPage.test.tsx
 *
 * Phase 80I1 Task 3 - the Template Verification page: the list button, the
 * route for a signed-in non-admin user (the REAL App, as
 * phase77WorkEntryPage.test.tsx renders it), ranges, create, edit, lock, the
 * blind plan view, confirm sample, delete, and a refusal shown as it is.
 *
 * The services are mocked (templateVerificationService, recorderTemplateService);
 * the records are built from the real Force Rev.3 fixture, re-keyed to a
 * published template id that is NOT the fixture's, as the 80H RESULT section 9
 * says a published template may have.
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
  currentUser: { uid: 'prep1', email: 'prep@example.com', firstName: 'Pat', lastName: 'Preparer', role: 'staff' },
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
vi.mock('../../contexts/PermissionContext', () => ({
  PermissionProvider: ({ children }: { children: React.ReactNode }) => children,
  usePermissions: () => ({ can: (permission: string) => PERMS.held.has(permission), loading: false }),
}));
vi.mock('../../contexts/PdfSettingsContext', () => ({
  PdfSettingsProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('../../contexts/CompanyInfoContext', () => ({
  CompanyInfoProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('../../components/NotificationBell', () => ({ NotificationBell: () => null }));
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
  listForTemplate: vi.fn(),
  get: vi.fn(),
  getConfirmations: vi.fn(),
  confirmFormula: vi.fn(),
  getEntries: vi.fn(),
  approve: vi.fn(),
}));
vi.mock('../../services/templateVerificationService', () => ({ templateVerificationService: SVC }));

const TPL = vi.hoisted(() => ({ getTemplateById: vi.fn(), getAllVersions: vi.fn(), getAllTemplates: vi.fn() }));
vi.mock('../../services/recorderTemplateService', () => ({ recorderTemplateService: TPL }));
vi.mock('../../services/certificateNumberConfigService', () => ({
  certificateNumberConfigService: { getActiveConfigs: async () => [] },
}));

// Every page App imports, except the list page and the new page: a stub (as phase77WorkEntryPage.test.tsx).
const { stub } = await vi.hoisted(async () => {
  const { createElement } = await import('react');
  return { stub: (name: string) => () => createElement('h1', null, name) };
});
vi.mock('../../components/LoginPage', () => ({ LoginPage: stub('Login page') }));
vi.mock('../PublicServiceRequestPage', () => ({ PublicServiceRequestPage: stub('Public page') }));
vi.mock('../JobsPage', () => ({ JobsPage: stub('Jobs page') }));
vi.mock('../JobDetailPage', () => ({ default: stub('Job detail page') }));
vi.mock('../CustomersPage', () => ({ CustomersPage: stub('Customers page') }));
vi.mock('../CustomerDetailPage', () => ({ CustomerDetailPage: stub('Customer detail page') }));
vi.mock('../CustomerInstrumentPage', () => ({ CustomerInstrumentPage: stub('Instrument page') }));
vi.mock('../InstrumentLogEntryPage', () => ({ InstrumentLogEntryPage: stub('Log entry page') }));
vi.mock('../InstrumentLogFormPage', () => ({ InstrumentLogFormPage: stub('Log form page') }));
vi.mock('../CustomerFollowUpPage', () => ({ CustomerFollowUpPage: stub('Follow-up page') }));
vi.mock('../PendingJobsPage', () => ({ PendingJobsPage: stub('Pending page') }));
vi.mock('../StaffPage', () => ({ StaffPage: stub('Staff page') }));
vi.mock('../StaffPerformanceDashboard', () => ({ StaffPerformanceDashboard: stub('Staff performance page') }));
vi.mock('../DocumentIndexPage', () => ({ DocumentIndexPage: stub('Documents page') }));
vi.mock('../RecycleBinPage', () => ({ RecycleBinPage: stub('Recycle bin page') }));
vi.mock('../SettingsPage', () => ({ SettingsPage: stub('Settings page') }));
vi.mock('../RecorderTemplateBuilderPage', () => ({ RecorderTemplateBuilderPage: stub('Builder page') }));
vi.mock('../VoidedRecordsPage', () => ({ VoidedRecordsPage: stub('Voided page') }));
vi.mock('../RecordEntryPage', () => ({ default: stub('Record page') }));
vi.mock('../equipment/EquipmentDashboardPage', () => ({ EquipmentDashboardPage: stub('Equipment page') }));
vi.mock('../equipment/RegistrationWizardPage', () => ({ RegistrationWizardPage: stub('Wizard page') }));
vi.mock('../equipment/EquipmentDetailPage', () => ({ EquipmentDetailPage: stub('Equipment detail page') }));
vi.mock('../equipment/UsageLogNewPage', () => ({ UsageLogNewPage: stub('Usage new page') }));
vi.mock('../equipment/UsageLogHistoryPage', () => ({ UsageLogHistoryPage: stub('Usage history page') }));
vi.mock('../equipment/CalibrationPlanPage', () => ({ CalibrationPlanPage: stub('Plan page') }));
vi.mock('../equipment/RetirementPage', () => ({ RetirementPage: stub('Retire page') }));

import App from '../../App';
import { TemplateVerificationPage } from '../TemplateVerificationPage';
import { RecorderTemplatesListPage } from '../RecorderTemplatesListPage';
import { useToast } from '../../hooks/useToast';
import { FORCE_REV3_TEMPLATE } from '../../services/__tests__/fixtures/forceIso7500Rev3Template';
import { DEFAULT_TEMPLATE_RANGES } from '../../services/templateVerification/defaultRanges';
import { buildDraftContent, diffSets, planFromSets } from '../../services/templateVerification/verificationRecord';
import { editableLeaves } from '../../services/templateVerification/verificationScreenModel';
import type { CoverageReport } from '../../services/templateVerification/mockupGenerator';
import type { MockInputSet } from '../../services/templateVerification/mockupInputSet';
import type { SamplePlan } from '../../services/templateVerification/samplePlan';
import type { StoredTemplateRanges } from '../../services/templateVerificationService';
import type { RecorderTemplate, RecorderTemplateVersion } from '../../types';
import type { TemplateVerification, VerificationSignature } from '../../types/templateVerification';

// -- The data ---------------------------------------------------------------------------

/** A published template id that is not the fixture's (so the ranges must be re-keyed). */
const TID = 'published-force-template';
const RECORD_ID = `${TID}_v2`;
const PREPARE = 'templateVerification.prepare';
const RANGES = 'recorderTemplates.edit';
const NO_PREPARE = "You do not hold the permission 'templateVerification.prepare'.";
const NO_RANGES = "You do not hold the permission 'recorderTemplates.edit'.";

function templateAt(version: number): RecorderTemplate {
  return { ...FORCE_REV3_TEMPLATE, id: TID, name: 'Force Rev.3 (published)', status: version > 0 ? 'active' : 'draft', version };
}

function versionDoc(version: number): RecorderTemplateVersion {
  return {
    id: `${TID}_v${version}`,
    templateId: TID,
    version,
    snapshot: templateAt(version),
    publishedAt: new Date('2026-11-11T00:00:00.000Z'),
    publishedBy: 'admin1',
  };
}

const FORCE_RANGES_KEYED = { ...DEFAULT_TEMPLATE_RANGES[0].ranges, templateId: TID };

let content: ReturnType<typeof buildDraftContent>;
let snapshot: RecorderTemplate;
let generated: MockInputSet[];
let planJson: string;
let plan: SamplePlan;

beforeAll(() => {
  content = buildDraftContent(templateAt(2), FORCE_RANGES_KEYED);
  snapshot = JSON.parse(content.snapshotJson) as RecorderTemplate;
  const report = JSON.parse(content.generatedReportJson) as CoverageReport;
  generated = report.sets.map(({ set }) => set);
  plan = planFromSets(snapshot, JSON.parse(content.setsJson) as MockInputSet[], report);
  planJson = JSON.stringify(plan);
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
    createdAt: new Date('2026-11-19T03:00:00.000Z'),
    createdBy: 'prep1',
    updatedAt: new Date('2026-11-19T03:00:00.000Z'),
    updatedBy: 'prep1',
    ...over,
  };
}

const lockedRecord = (over: Partial<TemplateVerification> = {}) =>
  draftRecord({ setsLockedAt: new Date('2026-11-19T04:00:00.000Z'), setsLockedBy: 'prep1', planJson, ...over });

function storedRanges(): StoredTemplateRanges {
  return { templateId: TID, ranges: FORCE_RANGES_KEYED, updatedAt: new Date('2026-11-19T02:00:00.000Z'), updatedBy: 'appr1' };
}

function signature(uid: string, name: string, iso: string): VerificationSignature {
  return { signatureData: 'data:image/png;base64,AAAA', signerName: name, signedDate: new Date(iso), signedByUid: uid };
}

/** What the mocked services read: the records of the template and its stored ranges. */
let store: { records: TemplateVerification[]; ranges: StoredTemplateRanges | null };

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

const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const labelOf = (path: string, setIndex = 0) =>
  `${generated[setIndex].setId}: ${editableLeaves(snapshot, generated[setIndex]).find((leaf) => leaf.path === path)!.where}`;

beforeEach(() => {
  PERMS.held = new Set([PREPARE, RANGES]);
  store = { records: [], ranges: null };
  for (const fn of Object.values(SVC)) fn.mockReset();
  for (const fn of Object.values(TPL)) fn.mockReset();
  TPL.getTemplateById.mockImplementation(async () => templateAt(2));
  TPL.getAllVersions.mockImplementation(async () => [versionDoc(1), versionDoc(2)]);
  SVC.listForTemplate.mockImplementation(async () => store.records.map((r) => ({ ...r })));
  SVC.getRanges.mockImplementation(async () => store.ranges);
  SVC.getConfirmations.mockImplementation(async () => []);
  SVC.getEntries.mockImplementation(async () => []);
});

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await new Promise((r) => setTimeout(r, 10));
});

// -- a. The list page -------------------------------------------------------------------

describe('80I1 3a - the Verification button on the Recorder Templates list', () => {
  it('shown for a published template, absent for a never published one, opens the new route; no Validation button (V126)', async () => {
    TPL.getAllTemplates.mockResolvedValue([
      { ...templateAt(2), id: 'published-1', name: 'Published one' },
      { ...templateAt(0), id: 'draft-1', name: 'Never published' },
    ]);
    render(
      <MemoryRouter initialEntries={['/recorder-templates']}>
        <Routes>
          <Route path="/recorder-templates" element={<RecorderTemplatesListPage />} />
          <Route path="/recorder-templates/:templateId/verification" element={<p>verification page for the route</p>} />
        </Routes>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.queryByText('Loading…')).toBeNull());
    const rowOf = (name: string) => screen.getByText(name).closest('div.rounded-xl') as HTMLElement;
    expect(within(rowOf('Never published')).queryByRole('button', { name: 'Verification' })).toBeNull();
    expect(within(rowOf('Never published')).queryByRole('button', { name: 'Validation' })).toBeNull();
    const published = within(rowOf('Published one'));
    expect(published.queryByRole('button', { name: 'Validation' })).toBeNull();
    // Right after the Edit / View button.
    const names = published.getAllByRole('button').map((b) => b.textContent);
    expect(['Edit', 'View']).toContain(names[names.indexOf('Verification') - 1]);
    fireEvent.click(published.getByRole('button', { name: 'Verification' }));
    expect(screen.getByText('verification page for the route')).toBeTruthy();
  });
});

// -- b. The route -----------------------------------------------------------------------

describe('80I1 3b - the route, through the real App', () => {
  it('renders the page for a signed-in NON-admin user; the old validation route is gone and goes to Jobs (V126)', async () => {
    PERMS.held = new Set();
    window.history.replaceState(null, '', `/recorder-templates/${TID}/verification`);
    render(<App />);
    expect(await screen.findByText('Template Verification', {}, { timeout: 20000 })).toBeTruthy();
    expect(await screen.findByText(/Force Rev\.3 \(published\) — latest published version v2/)).toBeTruthy();
    expect(window.location.pathname).toBe(`/recorder-templates/${TID}/verification`);
    // Without the permission the button is disabled and says why.
    expect(button('Save ranges').disabled).toBe(true);
    expect(screen.getByText(NO_RANGES)).toBeTruthy();
    cleanup();
    window.history.replaceState(null, '', `/recorder-templates/${TID}/validation`);
    render(<App />);
    expect(await screen.findByText('Jobs page')).toBeTruthy();
    expect(screen.queryByText('Old validation page')).toBeNull();
  }, 30000);
});

// -- c. Ranges ----------------------------------------------------------------------------

describe('80I1 3c - ranges', () => {
  it('Save calls saveRanges with the chosen default re-keyed to the template id (no confirm when none are stored)', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    SVC.saveRanges.mockImplementation(async (_id: string, ranges: StoredTemplateRanges['ranges']) => {
      store.ranges = { ...storedRanges(), ranges };
      return store.ranges;
    });
    await renderPage();
    expect(screen.getByText('No ranges are stored for this template.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Default range set'), { target: { value: '1' } });
    fireEvent.click(button('Save ranges'));
    await waitFor(() => expect(SVC.saveRanges).toHaveBeenCalledTimes(1));
    const [id, ranges, uid] = SVC.saveRanges.mock.calls[0];
    expect(id).toBe(TID);
    expect(uid).toBe('prep1');
    expect(ranges).toEqual({ ...DEFAULT_TEMPLATE_RANGES[1].ranges, templateId: TID });
    expect(DEFAULT_TEMPLATE_RANGES[1].ranges.templateId).not.toBe(TID);
    expect(confirm).not.toHaveBeenCalled();
    expect(await screen.findByText(/Ranges stored .* by Alex Approver \(the default set "Crosshead Displacement ASTM E2309 Rev\.2"\)\./)).toBeTruthy();
  });

  it('disabled, with the reason, without recorderTemplates.edit', async () => {
    PERMS.held = new Set([PREPARE]);
    await renderPage();
    expect(button('Save ranges').disabled).toBe(true);
    expect(screen.getByText(NO_RANGES)).toBeTruthy();
  });

  it('asks before replacing stored ranges; a No saves nothing', async () => {
    store.ranges = storedRanges();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await renderPage();
    expect(screen.getByText(/Ranges stored .* by Alex Approver \(the default set "Force ISO 7500-1 Rev\.3"\)\./)).toBeTruthy();
    expect(screen.getByTestId('stored-ranges').textContent).toBe(JSON.stringify(FORCE_RANGES_KEYED, null, 2));
    fireEvent.click(button('Save ranges'));
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm.mock.calls[0][0]).toContain('Replace them with "Force ISO 7500-1 Rev.3"?');
    expect(SVC.saveRanges).not.toHaveBeenCalled();
  });
});

// -- d. Create ----------------------------------------------------------------------------

describe('80I1 3d - create the draft', () => {
  it('createDraft(templateId, latest version, uid), with "Generating test data..." while it runs', async () => {
    store.ranges = storedRanges();
    let finish: () => void = () => undefined;
    SVC.createDraft.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = () => {
            store.records = [draftRecord()];
            resolve(store.records[0]);
          };
        }),
    );
    await renderPage();
    fireEvent.click(button('Create verification draft'));
    expect(await screen.findByText('Generating test data...')).toBeTruthy();
    expect(SVC.createDraft).toHaveBeenCalledWith(TID, 2, 'prep1');
    // Every button of the page is disabled while it runs.
    expect(screen.getAllByRole('button').filter((b) => b.textContent !== '← Template Verification').every((b) => (b as HTMLButtonElement).disabled)).toBe(true);
    finish();
    expect(await screen.findByText(`Verification ${RECORD_ID}`)).toBeTruthy();
    expect(screen.queryByText('Generating test data...')).toBeNull();
    expect(screen.getByText('Test data: 11 sets. Check the values; edit any that should be different, then save and lock them.')).toBeTruthy();
    for (const set of generated) expect(screen.getByText(set.setId, { selector: 'summary span' })).toBeTruthy();
  });

  it('disabled without the prepare permission (reason shown) and without stored ranges', async () => {
    PERMS.held = new Set([RANGES]);
    store.ranges = storedRanges();
    await renderPage();
    expect(button('Create verification draft').disabled).toBe(true);
    expect(screen.getByText(NO_PREPARE)).toBeTruthy();
    cleanup();
    PERMS.held = new Set([PREPARE, RANGES]);
    store.ranges = null;
    await renderPage();
    expect(button('Create verification draft').disabled).toBe(true);
    expect(screen.getByText('Save the ranges first: the draft is generated from them.')).toBeTruthy();
    expect(SVC.createDraft).not.toHaveBeenCalled();
  });
});

// -- e. Edit ------------------------------------------------------------------------------

const NUMBER_PATH = 'directions.T.rows.0.M_U1';
const TICK_PATH = 'recordInputs.REV';

describe('80I1 3e - edit the test data', () => {
  it('one number cell and one tick box: saveSets gets sets with exactly those two differences; the edit is then listed', async () => {
    store.ranges = storedRanges();
    store.records = [draftRecord()];
    SVC.saveSets.mockImplementation(async (_id: string, sets: MockInputSet[]) => {
      store.records = [
        draftRecord({
          setsJson: JSON.stringify(sets),
          setEdits: diffSets(generated, sets).map((d) => ({ ...d, editedBy: 'prep1', editedAt: new Date('2026-11-19T03:30:00.000Z') })),
        }),
      ];
      return store.records[0];
    });
    await renderPage();
    const numberLeaf = editableLeaves(snapshot, generated[0]).find((leaf) => leaf.path === NUMBER_PATH)!;
    const tickLeaf = editableLeaves(snapshot, generated[0]).find((leaf) => leaf.path === TICK_PATH)!;
    const numberBox = screen.getByLabelText(labelOf(NUMBER_PATH)) as HTMLInputElement;
    expect(numberBox.value).toBe(String(numberLeaf.value));
    expect(button('Save edits').disabled).toBe(true);
    const newValue = (numberLeaf.value as number) + 1;
    fireEvent.change(numberBox, { target: { value: String(newValue) } });
    fireEvent.click(screen.getByLabelText(labelOf(TICK_PATH)));
    expect(screen.getByText('2 unsaved edits')).toBeTruthy();
    fireEvent.click(button('Save edits'));
    await waitFor(() => expect(SVC.saveSets).toHaveBeenCalledTimes(1));
    const [id, sets, uid] = SVC.saveSets.mock.calls[0];
    expect([id, uid]).toEqual([RECORD_ID, 'prep1']);
    expect(diffSets(generated, sets)).toEqual([
      { setId: 'S01', path: TICK_PATH, originalJson: JSON.stringify(tickLeaf.value), valueJson: JSON.stringify(!tickLeaf.value) },
      { setId: 'S01', path: NUMBER_PATH, originalJson: JSON.stringify(numberLeaf.value), valueJson: JSON.stringify(newValue) },
    ]);
    const edits = await screen.findByRole('table', { name: 'Edited values' });
    expect(within(edits).getByText(`${JSON.stringify(numberLeaf.value)} → ${JSON.stringify(newValue)}`)).toBeTruthy();
    expect(within(edits).getByText(numberLeaf.where)).toBeTruthy();
    expect(within(edits).getAllByText('Pat Preparer')).toHaveLength(2);
  });

  it('an invalid number shows the issue and Save is disabled', async () => {
    store.ranges = storedRanges();
    store.records = [draftRecord()];
    await renderPage();
    const numberBox = screen.getByLabelText(labelOf(NUMBER_PATH)) as HTMLInputElement;
    fireEvent.change(numberBox, { target: { value: '1,0' } });
    expect(numberBox.value).toBe('1,0');
    expect(screen.getByText(/'1,0' is not a number/)).toBeTruthy();
    expect(button('Save edits').disabled).toBe(true);
    expect(screen.getByText('Correct the values marked in red first.')).toBeTruthy();
    expect(button('Lock test data').disabled).toBe(true);
    fireEvent.click(button('Discard edits'));
    expect(screen.queryByText(/'1,0' is not a number/)).toBeNull();
    expect((screen.getByLabelText(labelOf(NUMBER_PATH)) as HTMLInputElement).value).toBe(
      String(editableLeaves(snapshot, generated[0]).find((leaf) => leaf.path === NUMBER_PATH)!.value),
    );
    expect(SVC.saveSets).not.toHaveBeenCalled();
  });
});

// -- f. Lock ------------------------------------------------------------------------------

describe('80I1 3f - lock', () => {
  it('disabled while edits are unsaved; after save, confirm -> lockSets', async () => {
    store.ranges = storedRanges();
    store.records = [draftRecord()];
    SVC.saveSets.mockImplementation(async (_id: string, sets: MockInputSet[]) => {
      store.records = [draftRecord({ setsJson: JSON.stringify(sets) })];
      return store.records[0];
    });
    SVC.lockSets.mockImplementation(async () => {
      store.records = [lockedRecord()];
      return store.records[0];
    });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    await renderPage();
    expect(button('Lock test data').disabled).toBe(false);
    fireEvent.click(screen.getByLabelText(labelOf(TICK_PATH)));
    expect(button('Lock test data').disabled).toBe(true);
    expect(screen.getByText('Save or discard the edits first.')).toBeTruthy();
    fireEvent.click(button('Save edits'));
    await waitFor(() => expect(SVC.saveSets).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(button('Lock test data').disabled).toBe(false));
    fireEvent.click(button('Lock test data'));
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm.mock.calls[0][0]).toContain('After locking, the test data cannot be changed.');
    await waitFor(() => expect(SVC.lockSets).toHaveBeenCalledWith(RECORD_ID, 'prep1'));
    expect(await screen.findByText('Hand-calculation sample')).toBeTruthy();
  });

  it('a No to the confirm locks nothing', async () => {
    store.records = [draftRecord()];
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    await renderPage();
    fireEvent.click(button('Lock test data'));
    expect(SVC.lockSets).not.toHaveBeenCalled();
  });
});

// -- g. Blind -----------------------------------------------------------------------------

describe('80I1 3g - blind: a locked record shows the plan steps and no app value', () => {
  it('103 plan rows; no app value of 8 or more characters anywhere in the page text; the totals', async () => {
    store.ranges = storedRanges();
    store.records = [lockedRecord()];
    await renderPage();
    expect(screen.getAllByTestId('plan-row')).toHaveLength(103);
    expect(screen.getByTestId('plan-totals').textContent).toBe('57 formulas, 104 branch outcomes, 103 steps');
    // Locked: the sets are read-only (no text box, no tick box).
    expect(document.querySelectorAll('input').length).toBe(0);
    const text = document.body.textContent ?? '';
    const long = plan.steps.filter((step) => String(step.appValue).length >= 8);
    expect(long.length).toBeGreaterThan(0);
    for (const step of long) expect(text.includes(String(step.appValue)), `step ${step.stepNo}`).toBe(false);
    // The page is not blind by accident: set values (8+ characters) are on it.
    const setValue = editableLeaves(snapshot, generated[0]).find((leaf) => typeof leaf.value === 'number' && String(leaf.value).length >= 8)!;
    expect(text).toContain(String(setValue.value));
    for (const word of ['appValue', 'aggregates', 'conclusionJson', 'generatedReportJson']) expect(text).not.toContain(word);
  });
});

// -- h. Confirm sample -------------------------------------------------------------------

describe('80I1 3h - confirm sample', () => {
  it('confirmSample; afterwards the confirmed line and no Confirm button', async () => {
    store.records = [lockedRecord()];
    SVC.confirmSample.mockImplementation(async () => {
      store.records = [lockedRecord({ sampleConfirmedAt: new Date('2026-11-19T05:00:00.000Z'), sampleConfirmedBy: 'prep1' })];
      return store.records[0];
    });
    await renderPage();
    fireEvent.click(button('Confirm sample'));
    await waitFor(() => expect(SVC.confirmSample).toHaveBeenCalledWith(RECORD_ID, 'prep1'));
    expect(await screen.findByText(/^Sample confirmed .* by Pat Preparer\.$/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Confirm sample' })).toBeNull();
  });

  it('disabled, with the reason, without the prepare permission', async () => {
    PERMS.held = new Set();
    store.records = [lockedRecord()];
    await renderPage();
    expect(button('Confirm sample').disabled).toBe(true);
    expect(button('Delete draft').disabled).toBe(true);
    expect(screen.getAllByText(NO_PREPARE).length).toBeGreaterThanOrEqual(2);
  });
});

// -- i. Delete; prepared and approved ----------------------------------------------------

describe('80I1 3i - delete the draft; a prepared or approved record has no action', () => {
  it('deleteDraft after confirm; the page returns to "Create verification draft"', async () => {
    store.ranges = storedRanges();
    store.records = [lockedRecord({ sampleConfirmedAt: new Date('2026-11-19T05:00:00.000Z'), sampleConfirmedBy: 'prep1' })];
    SVC.deleteDraft.mockImplementation(async () => {
      store.records = [];
    });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    await renderPage();
    fireEvent.click(button('Delete draft'));
    expect(confirm).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(SVC.deleteDraft).toHaveBeenCalledWith(RECORD_ID, 'prep1'));
    expect(await screen.findByRole('button', { name: 'Create verification draft' })).toBeTruthy();
  });

  it.each([
    ['prepared', { status: 'prepared' as const, preparedSignature: signature('prep1', 'Pat Preparer', '2026-11-19T06:00:00.000Z') }],
    [
      'approved',
      {
        status: 'approved' as const,
        preparedSignature: signature('prep1', 'Pat Preparer', '2026-11-19T06:00:00.000Z'),
        approvedSignature: signature('appr1', 'Alex Approver', '2026-11-19T07:00:00.000Z'),
      },
    ],
  ])('a %s record: names and dates; no button that changes the record without the approve permission', async (status, over) => {
    store.ranges = storedRanges();
    store.records = [lockedRecord({ sampleConfirmedAt: new Date('2026-11-19T05:00:00.000Z'), sampleConfirmedBy: 'prep1', ...over })];
    await renderPage();
    const section = screen.getByRole('region', { name: 'Verification record' });
    // App fix 42 (2026-12-16): a holder of prepare may send a prepared record back to draft.
    const allowed = ['View photo', 'Reload hand values', 'Download report', ...(status === 'prepared' ? ['Return to draft…'] : [])];
    for (const b of within(section).queryAllByRole('button')) expect(allowed).toContain(b.textContent);
    expect(within(section).getByText(status)).toBeTruthy();
    expect(within(section).getByText(/^Prepared by: Pat Preparer, /)).toBeTruthy();
    if (status === 'approved') expect(within(section).getByText(/^Approved by: Alex Approver, /)).toBeTruthy();
    for (const name of ['Delete draft', 'Save edits', 'Lock test data', 'Confirm sample', 'Create verification draft']) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
    expect(screen.queryAllByTestId('plan-row')).toHaveLength(0);
  });

  it('records of other versions are listed (id, status) without actions', async () => {
    store.records = [
      { ...draftRecord({ id: `${TID}_v1`, version: 1, status: 'approved' }) },
      draftRecord(),
    ];
    await renderPage();
    expect(screen.getByText('Other verification records of this template')).toBeTruthy();
    expect(screen.getByText(`${TID}_v1`)).toBeTruthy();
    expect(screen.getByText(`Verification ${RECORD_ID}`)).toBeTruthy();
  });

  it('no published version: the sentence and no actions', async () => {
    TPL.getAllVersions.mockImplementation(async () => []);
    TPL.getTemplateById.mockImplementation(async () => templateAt(0));
    await renderPage();
    expect(screen.getByText('This template has no published version yet.')).toBeTruthy();
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['← Template Verification']);
    expect(SVC.listForTemplate).not.toHaveBeenCalled();
    expect(SVC.getRanges).not.toHaveBeenCalled();
  });
});

// -- j. A refusal ------------------------------------------------------------------------

describe('80I1 3j - a refusal is shown as it is', () => {
  it('lockSets refuses: its exact sentence on the page and in a toast, and the record is reloaded', async () => {
    const sentence =
      `Template verification '${RECORD_ID}' cannot have its test sets locked: no plan can be built from its test sets: ` +
      'not covered: M_B20#0:true. Nothing was written.';
    store.records = [draftRecord()];
    SVC.lockSets.mockRejectedValue(new Error(sentence));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await renderPage();
    const loads = SVC.listForTemplate.mock.calls.length;
    fireEvent.click(button('Lock test data'));
    expect((await screen.findByTestId('action-error')).textContent).toBe(sentence);
    expect(screen.getAllByTestId('toast').map((t) => t.textContent)).toContain(sentence);
    await waitFor(() => expect(SVC.listForTemplate.mock.calls.length).toBe(loads + 1));
    expect(SVC.lockSets).toHaveBeenCalledTimes(1);
  });
});
