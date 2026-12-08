/** @vitest-environment jsdom */
/**
 * phase80i2bPreparerSection.test.tsx
 *
 * Phase 80I2B Task 4e - the Template Verification page with the preparer
 * section (TemplateVerificationPreparer.tsx): the two texts, Sign as preparer
 * (blocked, enabled, too large), a refused Save edits that keeps the edit
 * (V70, and the owner's ruling for a record locked meanwhile), Delete unused
 * photos (4c) and Delete leftover photos (4d).
 *
 * The page is rendered in a MemoryRouter as phase80i1TemplateVerificationPage.test.tsx
 * renders it. templateVerificationService is mocked with importOriginal (its
 * constants are real), recorderTemplateService and templateVerificationPhoto are
 * mocked. RecordSignOffModal is replaced by a stub that confirms a given
 * signature (a canvas cannot be drawn in jsdom); its own file is not changed.
 * The records are built from the real Force Rev.3 fixture.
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
    uid: 'prep1',
    email: 'prep@example.com',
    firstName: 'Pat',
    lastName: 'Preparer',
    role: 'staff',
    position: 'Technician' as string | undefined,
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
    users: [{ uid: 'prep1', email: 'prep@example.com', displayName: 'Pat Preparer', role: 'staff' }],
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
              signedDate: new Date('2026-11-20T09:00:00.000Z'),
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
import { MAX_VERIFICATION_TEXT_LENGTH } from '../../services/templateVerificationService';
import { FORCE_REV3_TEMPLATE } from '../../services/__tests__/fixtures/forceIso7500Rev3Template';
import { DEFAULT_TEMPLATE_RANGES } from '../../services/templateVerification/defaultRanges';
import { buildDraftContent, planFromSets } from '../../services/templateVerification/verificationRecord';
import { editableLeaves } from '../../services/templateVerification/verificationScreenModel';
import { isNumericStep } from '../../services/templateVerification/verificationEvidence';
import {
  PREPARER_TEXT,
  PREPARER_TEXT_MAX_LENGTH,
  missingStepsText,
  preparedSignatureRoom,
} from '../../services/templateVerification/preparerModel';
import type { CoverageReport } from '../../services/templateVerification/mockupGenerator';
import type { MockInputSet } from '../../services/templateVerification/mockupInputSet';
import type { SamplePlan } from '../../services/templateVerification/samplePlan';
import type { StoredTemplateRanges } from '../../services/templateVerificationService';
import type { RecorderTemplate, RecorderTemplateVersion } from '../../types';
import type { HandEntry, TemplateVerification, VerificationEvidence } from '../../types/templateVerification';

// -- The data ---------------------------------------------------------------------------

const TID = 'published-force-template';
const RECORD_ID = `${TID}_v2`;
const UID = 'prep1';
const PREPARE = 'templateVerification.prepare';
const AT = new Date('2026-11-20T03:00:00.000Z');

function templateAt(version: number): RecorderTemplate {
  return { ...FORCE_REV3_TEMPLATE, id: TID, name: 'Force Rev.3 (published)', status: 'active', version };
}

function versionDoc(version: number): RecorderTemplateVersion {
  return { id: `${TID}_v${version}`, templateId: TID, version, snapshot: templateAt(version), publishedAt: AT, publishedBy: 'admin1' };
}

const RANGES_KEYED = { ...DEFAULT_TEMPLATE_RANGES[0].ranges, templateId: TID };

let content: ReturnType<typeof buildDraftContent>;
let snapshot: RecorderTemplate;
let generated: MockInputSet[];
let plan: SamplePlan;
let planJson: string;

beforeAll(() => {
  content = buildDraftContent(templateAt(2), RANGES_KEYED);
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
    createdAt: AT,
    createdBy: UID,
    updatedAt: AT,
    updatedBy: UID,
    ...over,
  };
}

const lockedRecord = (over: Partial<TemplateVerification> = {}) =>
  draftRecord({ setsLockedAt: new Date('2026-11-19T04:00:00.000Z'), setsLockedBy: UID, planJson, ...over });
const confirmedRecord = (over: Partial<TemplateVerification> = {}) =>
  lockedRecord({ sampleConfirmedAt: new Date('2026-11-19T05:00:00.000Z'), sampleConfirmedBy: UID, ...over });

function evidenceOf(entryId: string): VerificationEvidence {
  const sha256 = 'AB'.repeat(32);
  return { path: `templateVerifications/${RECORD_ID}/evidence/${entryId}/${sha256}`, fileName: `${entryId}.png`, contentType: 'image/png', bytes: 10, sha256 };
}

/** Every step entered, each number step with its photo. */
function allEntries(): HandEntry[] {
  return plan.steps.map((step) => ({
    id: `s${step.stepNo}_1`,
    stepNo: step.stepNo,
    n: 1,
    kind: 'entry',
    valueText: String(step.appValue),
    correctsEntryId: null,
    reason: null,
    enteredBy: UID,
    enteredAt: AT,
    evidence: isNumericStep(step) ? evidenceOf(`s${step.stepNo}_1`) : null,
  }));
}

const storedRanges = (): StoredTemplateRanges => ({ templateId: TID, ranges: RANGES_KEYED, updatedAt: AT, updatedBy: 'appr1' });

let store: { records: TemplateVerification[]; entries: HandEntry[] };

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
const toasts = () => screen.queryAllByTestId('toast').map((t) => t.textContent);
const preparer = () => screen.getByRole('region', { name: 'Preparer' });
const textBox = (title: string) => within(preparer()).getByLabelText(title) as HTMLInputElement;
const blockers = () => Array.from(screen.queryByTestId('sign-blockers')?.querySelectorAll('li') ?? []).map((li) => li.textContent);

beforeEach(() => {
  PERMS.held = new Set([PREPARE]);
  AUTH.currentUser.position = 'Technician';
  MODAL.signatureData = 'data:image/png;base64,AAAA';
  store = { records: [], entries: [] };
  for (const fn of Object.values(SVC)) fn.mockReset();
  for (const fn of Object.values(TPL)) fn.mockReset();
  TPL.getTemplateById.mockImplementation(async () => templateAt(2));
  TPL.getAllVersions.mockImplementation(async () => [versionDoc(1), versionDoc(2)]);
  SVC.listForTemplate.mockImplementation(async () => store.records.map((r) => ({ ...r })));
  SVC.getRanges.mockImplementation(async () => storedRanges());
  SVC.getEntries.mockImplementation(async () => store.entries.map((e) => ({ ...e })));
  const setText = (field: 'calculatorUsed' | 'platformValidationReport') => async (id: string, text: string) => {
    store.records = store.records.map((r) => (r.id === id ? { ...r, [field]: text.trim() } : r));
    return store.records.find((r) => r.id === id);
  };
  SVC.setCalculator.mockImplementation(setText('calculatorUsed'));
  SVC.setPlatformValidationReport.mockImplementation(setText('platformValidationReport'));
  SVC.getConfirmations.mockImplementation(async () => []);
});

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await new Promise((r) => setTimeout(r, 10));
});

// -- The texts ------------------------------------------------------------------------------

describe('80I2B 4e - the calculator used and the Platform Validation Report', () => {
  it('the screen limit is the service limit', () => {
    expect(PREPARER_TEXT_MAX_LENGTH).toBe(MAX_VERIFICATION_TEXT_LENGTH);
  });

  it('each text saves; the stored value comes back in the box; the lines under the boxes', async () => {
    store.records = [confirmedRecord()];
    await renderPage();
    expect(within(preparer()).getByText('The calculator must display at least 10 digits.')).toBeTruthy();
    expect(
      within(preparer()).getByText('The Platform Validation Report this verification relies on, e.g. its file name and date.'),
    ).toBeTruthy();
    expect(button('Save calculator used').disabled).toBe(true);

    fireEvent.change(textBox('Calculator used'), { target: { value: '  Casio fx-991EX, 10 digits  ' } });
    expect(within(preparer()).getByText('Unsaved')).toBeTruthy();
    expect(blockers()).toContain('Save or discard the change to the calculator used first.');
    fireEvent.click(button('Save calculator used'));
    await waitFor(() => expect(toasts()).toContain('Calculator used saved.'));
    expect(SVC.setCalculator).toHaveBeenCalledWith(RECORD_ID, '  Casio fx-991EX, 10 digits  ', UID);
    await waitFor(() => expect(textBox('Calculator used').value).toBe('Casio fx-991EX, 10 digits'));
    expect(within(preparer()).queryByText('Unsaved')).toBeNull();

    fireEvent.change(textBox('Platform Validation Report'), { target: { value: 'platform-validation-2026-11-12.md, 2026-11-12' } });
    fireEvent.click(button('Save Platform Validation Report'));
    await waitFor(() => expect(toasts()).toContain('Platform Validation Report saved.'));
    expect(SVC.setPlatformValidationReport).toHaveBeenCalledWith(RECORD_ID, 'platform-validation-2026-11-12.md, 2026-11-12', UID);
    await waitFor(() => expect(textBox('Platform Validation Report').value).toBe('platform-validation-2026-11-12.md, 2026-11-12'));
  });

  it('Discard puts the stored value back; a refused save keeps the typed text and shows the refusal', async () => {
    store.records = [confirmedRecord({ calculatorUsed: 'Casio fx-991EX' })];
    await renderPage();
    fireEvent.change(textBox('Calculator used'), { target: { value: 'Something else' } });
    fireEvent.click(within(preparer()).getAllByRole('button', { name: 'Discard' })[0]);
    expect(textBox('Calculator used').value).toBe('Casio fx-991EX');

    const sentence = `Template verification '${RECORD_ID}' cannot take the calculator used: it is prepared. Nothing was written.`;
    SVC.setCalculator.mockRejectedValue(new Error(sentence));
    fireEvent.change(textBox('Calculator used'), { target: { value: 'Typed again' } });
    fireEvent.click(button('Save calculator used'));
    expect((await screen.findByTestId('preparer-refusal')).textContent).toBe(sentence);
    expect(toasts()).toContain(sentence);
    await waitFor(() => expect(textBox('Calculator used').disabled).toBe(false));
    expect(textBox('Calculator used').value).toBe('Typed again');
  });

  it('a text over 300 characters cannot be saved', async () => {
    store.records = [confirmedRecord()];
    await renderPage();
    fireEvent.change(textBox('Calculator used'), { target: { value: 'x'.repeat(301) } });
    expect(button('Save calculator used').disabled).toBe(true);
    expect(within(preparer()).getByText('The text is 301 characters, over the 300 allowed.')).toBeTruthy();
  });
});

// -- Signing ----------------------------------------------------------------------------------

describe('80I2B 4e - Sign as preparer', () => {
  it('disabled with every sentence: no hand values, no texts, a blank Position', async () => {
    AUTH.currentUser.position = '  ';
    store.records = [confirmedRecord()];
    await renderPage();
    await waitFor(() => expect(blockers()).toContain(missingStepsText(103, 1)));
    expect(button('Sign as preparer').disabled).toBe(true);
    expect(blockers()).toEqual([
      PREPARER_TEXT.positionBlank,
      missingStepsText(103, 1),
      PREPARER_TEXT.calculatorNotFilled,
      PREPARER_TEXT.platformReportNotFilled,
    ]);
  });

  it('without the prepare permission: disabled, and says so', async () => {
    PERMS.held = new Set();
    store.records = [confirmedRecord({ calculatorUsed: 'Casio', platformValidationReport: 'PVR' })];
    store.entries = allEntries();
    await renderPage();
    await waitFor(() => expect(blockers()).toEqual([PREPARER_TEXT.noPermission]));
    expect(button('Sign as preparer').disabled).toBe(true);
  });

  it('enabled when nothing blocks; signPrepared receives the signature with signedByUid; the toast', async () => {
    store.records = [confirmedRecord({ calculatorUsed: 'Casio fx-991EX', platformValidationReport: 'pvr-2026-11-12.md' })];
    store.entries = allEntries();
    SVC.signPrepared.mockImplementation(async (id: string, signature: unknown) => {
      store.records = store.records.map((r) => (r.id === id ? { ...r, status: 'prepared', preparedSignature: signature as any } : r));
      return store.records[0];
    });
    await renderPage();
    await waitFor(() => expect(button('Sign as preparer').disabled).toBe(false));
    expect(screen.queryByTestId('sign-blockers')).toBeNull();
    fireEvent.click(button('Sign as preparer'));
    const dialog = screen.getByRole('dialog', { name: `Sign verification ${RECORD_ID} as preparer` });
    expect(within(dialog).getByTestId('modal-signer').textContent).toBe('Pat Preparer / Technician');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm test signature' }));
    await waitFor(() => expect(toasts()).toContain(`Verification ${RECORD_ID} signed by the preparer.`));
    expect(SVC.signPrepared).toHaveBeenCalledTimes(1);
    expect(SVC.signPrepared).toHaveBeenCalledWith(
      RECORD_ID,
      {
        signatureData: 'data:image/png;base64,AAAA',
        signerName: 'Pat Preparer',
        signedDate: new Date('2026-11-20T09:00:00.000Z'),
        signerPosition: 'Technician',
        signedByUid: UID,
      },
      UID,
    );
    await waitFor(() => expect(screen.getByText(/^Prepared by: Pat Preparer, /)).toBeTruthy());
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('region', { name: 'Preparer' })).toBeNull();
  });

  it('a signature larger than the room is refused on screen, without calling the service', async () => {
    const record = confirmedRecord({ calculatorUsed: 'Casio fx-991EX', platformValidationReport: 'pvr-2026-11-12.md' });
    store.records = [record];
    store.entries = allEntries();
    const room = preparedSignatureRoom(record, UID, { signerName: 'Pat Preparer', signerPosition: 'Technician', signedDate: AT });
    MODAL.signatureData = `data:image/png;base64,${'A'.repeat(room)}`;
    await renderPage();
    await waitFor(() => expect(button('Sign as preparer').disabled).toBe(false));
    fireEvent.click(button('Sign as preparer'));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm test signature' }));
    const expected =
      `The signature is ${MODAL.signatureData.length.toLocaleString('en-US')} characters, but this verification record ` +
      `can hold at most ${room.toLocaleString('en-US')}. Draw it again, or upload a smaller image.`;
    expect((await screen.findByTestId('preparer-refusal')).textContent).toBe(expected);
    expect(toasts()).toContain(expected);
    expect(SVC.signPrepared).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});

// -- V70: a refused Save edits keeps the edit ---------------------------------------------------

describe('80I2B 4e - a refused Save edits keeps the edit (V70)', () => {
  const firstNumberLeaf = () =>
    editableLeaves(snapshot, generated[0]).find((leaf) => leaf.editable && leaf.kind === 'number' && typeof leaf.value === 'number')!;
  const boxOf = () => {
    const leaf = firstNumberLeaf();
    return screen.getByLabelText(`${generated[0].setId}: ${leaf.where}`) as HTMLInputElement;
  };

  it('the record is still open: the typed value stays in its box, the unsaved count stays', async () => {
    store.records = [draftRecord()];
    const sentence = `Template verification '${RECORD_ID}' cannot take the edited sets: they are too large. Nothing was written.`;
    SVC.saveSets.mockRejectedValue(new Error(sentence));
    await renderPage();
    fireEvent.change(boxOf(), { target: { value: '12345.678' } });
    expect(screen.getByText('1 unsaved edit')).toBeTruthy();
    fireEvent.click(button('Save edits'));
    expect((await screen.findByTestId('action-error')).textContent).toBe(sentence);
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(boxOf().value).toBe('12345.678');
    expect(screen.getByText('1 unsaved edit')).toBeTruthy();
  });

  it('the sets were locked meanwhile (another tab): the tables show the locked value, the edit is listed as not saved', async () => {
    store.records = [draftRecord()];
    const leaf = firstNumberLeaf();
    const sentence = `Template verification '${RECORD_ID}' cannot take the edited sets: its test sets were locked. Nothing was written.`;
    SVC.saveSets.mockImplementation(async () => {
      store.records = [lockedRecord()];
      throw new Error(sentence);
    });
    await renderPage();
    fireEvent.change(boxOf(), { target: { value: '12345.678' } });
    fireEvent.click(button('Save edits'));
    expect((await screen.findByTestId('action-error')).textContent).toBe(sentence);
    const kept = await screen.findByRole('region', { name: 'These edits were not saved' });
    expect(within(kept).getByText('The test data is locked, so they cannot be saved. The tables show the locked values.')).toBeTruthy();
    const rows = within(kept).getAllByTestId('kept-edit');
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain(leaf.where);
    expect(rows[0].textContent).toContain(`${JSON.stringify(leaf.value)} → 12345.678`);
    // The read-only table shows the locked (stored) value, not the typed one.
    const tables = screen.getAllByRole('table', { name: new RegExp(`^${generated[0].setId} `) });
    expect(tables.length).toBeGreaterThan(0);
    for (const table of tables) expect(table.textContent).not.toContain('12345.678');
    expect(screen.queryByLabelText(`${generated[0].setId}: ${leaf.where}`)).toBeNull();
    fireEvent.click(within(kept).getByRole('button', { name: 'Discard edits' }));
    expect(screen.queryByRole('region', { name: 'These edits were not saved' })).toBeNull();
  });
});

// -- 4c / 4d: photos ---------------------------------------------------------------------------

describe('80I2B 4c - Delete unused photos', () => {
  it('only on a confirmed draft; asks first; reports the counts', async () => {
    store.records = [lockedRecord()];
    await renderPage();
    expect(screen.queryByRole('button', { name: 'Delete unused photos' })).toBeNull();
    cleanup();

    store.records = [confirmedRecord()];
    SVC.deleteUnnamedEvidence.mockResolvedValue({ deleted: 2, named: 5, recent: 1, unrecognised: [] });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    await renderPage();
    fireEvent.click(button('Delete unused photos'));
    expect(SVC.deleteUnnamedEvidence).not.toHaveBeenCalled();
    fireEvent.click(button('Delete unused photos'));
    expect(confirm).toHaveBeenLastCalledWith(
      'Delete the calculator photos that no hand value names? Nobody should be entering a hand value on this draft right now.',
    );
    await waitFor(() =>
      expect(toasts()).toContain(
        '2 unused photo(s) deleted; 5 kept (named by a hand value); 1 kept (stored less than 10 minutes ago).',
      ),
    );
    expect(SVC.deleteUnnamedEvidence).toHaveBeenCalledWith(RECORD_ID, UID);
  });

  it('names the files it did not recognise; without the permission the button says why', async () => {
    store.records = [confirmedRecord()];
    const odd = `templateVerifications/${RECORD_ID}/evidence/${'A'.repeat(64)}`;
    SVC.deleteUnnamedEvidence.mockResolvedValue({ deleted: 0, named: 0, recent: 0, unrecognised: [odd] });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await renderPage();
    fireEvent.click(button('Delete unused photos'));
    await waitFor(() =>
      expect(toasts()).toContain(
        `0 unused photo(s) deleted; 0 kept (named by a hand value); 0 kept (stored less than 10 minutes ago). ` +
          `Kept, not recognised as calculator photos of this draft: '${odd}'.`,
      ),
    );
    cleanup();
    PERMS.held = new Set();
    await renderPage();
    expect(button('Delete unused photos').disabled).toBe(true);
  });
});

describe('80I2B 4d - Delete leftover photos after a draft delete that left photos', () => {
  const leftMessage =
    `Template verification '${RECORD_ID}' was deleted with its hand values and confirmations, but these calculator photos ` +
    `could not be deleted: 'templateVerifications/${RECORD_ID}/evidence/s1_1/${'A'.repeat(64)}' (storage/retry-limit-exceeded); ` +
    'remove them with deleteLeftoverEvidence.';

  it('the record is gone: the message and the button; success deletes and clears it', async () => {
    store.records = [confirmedRecord()];
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    SVC.deleteDraft.mockImplementation(async () => {
      store.records = [];
      throw new Error(leftMessage);
    });
    SVC.deleteLeftoverEvidence.mockResolvedValueOnce(3);
    await renderPage();
    fireEvent.click(button('Delete draft'));
    const box = await screen.findByRole('region', { name: 'Leftover calculator photos' });
    expect(within(box).getByText(leftMessage)).toBeTruthy();
    fireEvent.click(within(box).getByRole('button', { name: 'Delete leftover photos' }));
    await waitFor(() => expect(toasts()).toContain('3 leftover photo(s) deleted.'));
    expect(SVC.deleteLeftoverEvidence).toHaveBeenCalledWith(RECORD_ID, UID);
    expect(screen.queryByRole('region', { name: 'Leftover calculator photos' })).toBeNull();
  });

  it('a refused leftover delete keeps the box and shows the refusal', async () => {
    store.records = [confirmedRecord()];
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    SVC.deleteDraft.mockImplementation(async () => {
      store.records = [];
      throw new Error(leftMessage);
    });
    const refused = `Template verification '${RECORD_ID}': the calculator photos under 'x' could not be listed (storage/unauthorized).`;
    SVC.deleteLeftoverEvidence.mockRejectedValueOnce(new Error(refused));
    await renderPage();
    fireEvent.click(button('Delete draft'));
    const box = await screen.findByRole('region', { name: 'Leftover calculator photos' });
    fireEvent.click(within(box).getByRole('button', { name: 'Delete leftover photos' }));
    expect((await screen.findByTestId('action-error')).textContent).toBe(refused);
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(screen.getByRole('region', { name: 'Leftover calculator photos' })).toBeTruthy();
  });

  it('a refused delete of a draft that still exists offers no leftover button', async () => {
    store.records = [confirmedRecord()];
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    SVC.deleteDraft.mockRejectedValue(new Error(`Template verification '${RECORD_ID}' cannot be deleted: it is prepared. Nothing was written.`));
    await renderPage();
    fireEvent.click(button('Delete draft'));
    await screen.findByTestId('action-error');
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(screen.queryByRole('region', { name: 'Leftover calculator photos' })).toBeNull();
  });
});
