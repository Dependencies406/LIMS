/** @vitest-environment jsdom */
/**
 * Phase 54B — the data record's button, picker and layout lock on screen.
 *
 * The REAL record page (fake Firestore, as phase50fVoidedNoPrintButton.test.tsx) renders the
 * REAL TemplateBasedRecordPdfGenerator twice and the REAL TemplateSelectorModal. Mocked: the
 * print service (no PDF is drawn), both layout locks, the template list, the builder, the grid.
 *
 *   - "Preview Data Record (Draft)" on a draft, "Print Data Record" on committed / reviewed /
 *     approved / superseded, neither on voided; the certificate button as before;
 *   - the data-record picker offers only 'calibrationDataRecords' (and global / blank) templates;
 *     the certificate picker never offers a 'calibrationDataRecords' template;
 *   - a reviewed record's first data-record print locks before the preview opens; a second print
 *     uses the lock with no picker; "Change layout" shows for an Admin only.
 */
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { CalibrationRecord, RecorderTemplate } from '../../types';

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  const fake = createFakeFirestore();
  return {
    ...fake,
    setDoc: vi.fn(fake.setDoc),
    updateDoc: vi.fn(fake.updateDoc),
    addDoc: vi.fn(fake.addDoc),
    deleteDoc: vi.fn(fake.deleteDoc),
    runTransaction: vi.fn(fake.runTransaction),
    writeBatch: vi.fn(() => {
      throw new Error('writeBatch is not available in the fake Firestore');
    }),
    auth: {},
    deleteField: () => ({ __deleteField: true }),
  };
});

const mocks = vi.hoisted(() => {
  const lockMocks = () => ({
    getLayout: vi.fn(),
    getLayoutEvents: vi.fn(),
    lockOnFirstFinalPrint: vi.fn(),
    changeLayout: vi.fn(),
    resolveLockedTemplate: vi.fn(),
  });
  return {
    // One stable user object: loadRecord depends on currentUser, so a new object per render would reload forever.
    user: { uid: 'admin1', displayName: 'Ada Admin', email: 'ada@lab.test', position: 'Quality Manager' },
    auth: { isAdmin: true },
    certificate: lockMocks(),
    dataRecord: lockMocks(),
    validateTemplate: vi.fn(),
    generatePdfBlob: vi.fn(),
    getAllTemplates: vi.fn(),
  };
});

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: mocks.user, isAdmin: mocks.auth.isAdmin }),
}));

vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

vi.mock('../../services/recordTemplatePrintService', () => ({
  recordTemplatePrintService: {
    validateTemplate: (...args: unknown[]) => mocks.validateTemplate(...args),
    generatePdfBlob: (...args: unknown[]) => mocks.generatePdfBlob(...args),
  },
}));

vi.mock('../../services/certificateLayoutService', () => {
  const lockServiceOf = (m: typeof mocks.certificate) => ({
    getLayout: (...args: unknown[]) => m.getLayout(...args),
    getLayoutEvents: (...args: unknown[]) => m.getLayoutEvents(...args),
    lockOnFirstFinalPrint: (...args: unknown[]) => m.lockOnFirstFinalPrint(...args),
    changeLayout: (...args: unknown[]) => m.changeLayout(...args),
    resolveLockedTemplate: (...args: unknown[]) => m.resolveLockedTemplate(...args),
  });
  return {
    certificateLayoutService: lockServiceOf(mocks.certificate),
    dataRecordLayoutService: lockServiceOf(mocks.dataRecord),
  };
});

vi.mock('../../services/pdfTemplateService', () => ({
  pdfTemplateService: { getAllTemplates: (...args: unknown[]) => mocks.getAllTemplates(...args) },
}));

vi.mock('../PdfTemplateBuilderModal', () => ({ PdfTemplateBuilderModal: () => null }));

vi.mock('../../modules/recorder/components/RecordingGrid', async () => {
  const ReactModule = await import('react');
  const RecordingGrid = ReactModule.forwardRef(function RecordingGridStandIn(props: any, ref) {
    ReactModule.useImperativeHandle(ref, () => ({
      updateComputedValues: () => {},
      updateSummaryValues: () => {},
      addRow: () => {},
      deleteSelectedRow: () => {},
      scrollToSection: () => {},
      updateHeaders: () => {},
    }));
    return ReactModule.createElement('div', { 'data-testid': 'recording-grid', 'data-rows': JSON.stringify(props.rows) });
  });
  return { RecordingGrid };
});

import * as firebaseMock from '../../services/firebase';
import RecordEntryPage from '../../pages/RecordEntryPage';
import { TemplateBasedRecordPdfGenerator } from '../TemplateBasedRecordPdfGenerator';
import { recorderTemplateService } from '../../services/recorderTemplateService';
import { calibrationRecordService } from '../../services/calibrationRecordService';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const TMP_ID = 'CAL-TMP-001';

const CERT_TEMPLATE = { id: 'c1', name: 'Force certificate', scope: 'calibrationRecords', pageSize: 'A4', elements: [], metadata: { version: 4 } };
const DATA_TEMPLATE = { id: 'd1', name: 'Force data record', scope: 'calibrationDataRecords', pageSize: 'A4', elements: [], metadata: { version: 2 } };
const OTHER_DATA_TEMPLATE = { id: 'd2', name: 'Other data record', scope: 'calibrationDataRecords', pageSize: 'A4', elements: [], metadata: { version: 7 } };
const GLOBAL_TEMPLATE = { id: 'g1', name: 'Global form', scope: 'global', pageSize: 'A4', elements: [] };
const LEGACY_TEMPLATE = { id: 'l1', name: 'Legacy form', pageSize: 'A4', elements: [] };
const JOB_TEMPLATE = { id: 'j1', name: 'Job form', scope: 'jobs', pageSize: 'A4', elements: [] };

const LOCK_D1 = {
  recordId: 'rec-1', templateId: 'd1', templateName: 'Force data record', version: 2,
  setAt: '2026-10-20T02:00:00.000Z', setByUid: 'admin1', setByName: 'Ada Admin',
};

const BUTTON_CLASS = 'px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50';

beforeEach(() => {
  store().clear();
  window.localStorage.clear();
  vi.clearAllMocks();
  // jsdom has no object URLs; the page itself still needs the real URL class (the router).
  (URL as unknown as Record<string, unknown>).createObjectURL = vi.fn(() => 'blob:test');
  (URL as unknown as Record<string, unknown>).revokeObjectURL = vi.fn();
  mocks.auth.isAdmin = true;
  for (const m of [mocks.certificate, mocks.dataRecord]) {
    m.getLayout.mockResolvedValue(null);
    m.getLayoutEvents.mockResolvedValue([]);
  }
  mocks.validateTemplate.mockResolvedValue([]);
  mocks.generatePdfBlob.mockResolvedValue({ blob: new Blob(['x'], { type: 'application/pdf' }), missingData: [] });
  mocks.getAllTemplates.mockResolvedValue([
    CERT_TEMPLATE, DATA_TEMPLATE, OTHER_DATA_TEMPLATE, GLOBAL_TEMPLATE, LEGACY_TEMPLATE, JOB_TEMPLATE,
  ]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// ── The page ────────────────────────────────────────────────────────────────

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'CTM Job',
      customerName: 'Acme Labs',
      startDate: '2026-01-01',
      assignedStaff: 'Tech One',
      equipment: [
        {
          id: ITEM_ID,
          name: 'Compression Testing Machine',
          serialNumber: 'SN-1',
          resolution: '0.01',
          unit: 'kN',
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          equipmentTypeId: EQTYPE_ID,
        },
      ],
    },
    version: 0,
  });
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
}

function templateInput() {
  return {
    name: 'test',
    equipmentTypeId: EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 2,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['CTM'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'M', label: 'Measurements', order: 0,
        columns: [
          { id: 'NOM', label: 'Nominal', order: 0, type: 'number' },
          { id: 'R', label: 'Reading', order: 1, type: 'number' },
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    recordInputs: [],
    directions: [],
    reportBlocks: [],
    createdBy: 'admin1',
    updatedBy: 'admin1',
  } as unknown as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>;
}

type PageStatus = 'draft' | 'committed' | 'reviewed' | 'approved';

/** A record taken to `status` through the real services (tech1 commits, two others sign). */
async function recordAt(status: PageStatus): Promise<string> {
  seedJob();
  const templateId = await recorderTemplateService.createTemplate(templateInput());
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  if (status === 'draft') return recordId;
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ M_NOM: 10, M_R: 10.1 }],
    environment: [{ roundIndex: 1, temperatureC: 21 }],
    environmentInstrumentId: TMP_ID,
    reportUnit: 'kN',
  });
  await calibrationRecordService.commitRecord(recordId, 'tech1');
  if (status === 'committed') return recordId;
  await calibrationRecordService.reviewRecord(
    recordId,
    { signatureData: 's', signerName: 'Rita Reviewer', signedDate: new Date(2026, 9, 15), signerPosition: 'Metrologist' },
    'reviewer1',
  );
  if (status === 'reviewed') return recordId;
  await calibrationRecordService.approveRecord(
    recordId,
    { signatureData: 's', signerName: 'Alan Approver', signedDate: new Date(2026, 9, 16), signerPosition: 'Technical Manager' },
    'approver1',
  );
  return recordId;
}

function renderPage() {
  render(
    <MemoryRouter initialEntries={[`/jobs/${JOB_ID}/items/${ITEM_ID}/record`]}>
      <Routes>
        <Route path="/jobs/:jobId/items/:itemId/record" element={<RecordEntryPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

const storedRecord = (recordId: string) => store().get(`records/${recordId}`)!.data;

/** The names in the open picker, in its order. */
const pickerNames = () =>
  [...document.querySelectorAll('.font-semibold.text-lg')].map((el) => el.textContent);

describe('Phase 54B — the record page shows the data record button', () => {
  it('draft: "Preview Data Record (Draft)" after the certificate button, same classes; no "Print Data Record"', async () => {
    const recordId = await recordAt('draft');
    expect(storedRecord(recordId).status).toBe('draft');
    renderPage();

    const certificate = await screen.findByRole('button', { name: 'Preview Certificate (Draft)' });
    const dataRecord = screen.getByRole('button', { name: 'Preview Data Record (Draft)' });
    expect(dataRecord.className).toBe(BUTTON_CLASS);
    expect(certificate.className).toBe(BUTTON_CLASS);
    expect(certificate.compareDocumentPosition(dataRecord) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Print Data Record' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Print Certificate' })).toBeNull();
  });

  it.each<PageStatus>(['committed', 'reviewed', 'approved'])(
    '%s: "Print Data Record" and "Print Certificate", one each',
    async (status) => {
      const recordId = await recordAt(status);
      expect(storedRecord(recordId).status).toBe(status);
      renderPage();

      expect(await screen.findByRole('button', { name: 'Print Certificate' })).toBeTruthy();
      expect(screen.getAllByRole('button', { name: 'Print Data Record' })).toHaveLength(1);
      expect(screen.getAllByRole('button', { name: 'Print Certificate' })).toHaveLength(1);
      expect(screen.getByRole('button', { name: 'Print Data Record' }).className).toBe(BUTTON_CLASS);
      expect(screen.queryByRole('button', { name: 'Preview Data Record (Draft)' })).toBeNull();
    },
  );

  it('reviewed: the data record reads its own lock at once; the certificate lock is not read', async () => {
    await recordAt('reviewed');
    renderPage();
    await screen.findByRole('button', { name: 'Print Data Record' });
    await waitFor(() => expect(mocks.dataRecord.getLayout).toHaveBeenCalled());
    expect(mocks.certificate.getLayout).not.toHaveBeenCalled();
  });

  it('superseded: "Print Data Record" too', async () => {
    // The item route never opens a superseded record (resolveRecordForItem skips it), so the
    // stored record is handed to the page read-only, exactly as resolveRecordForItem returns one.
    const recordId = await recordAt('approved');
    const stored = store().get(`records/${recordId}`)!;
    stored.data = { ...stored.data, status: 'superseded', supersededBy: 'rev-2' };
    const record = (await calibrationRecordService.getRecordsForItem(JOB_ID, ITEM_ID)).find((r) => r.id === recordId)!;
    expect(record.status).toBe('superseded');
    vi.spyOn(calibrationRecordService, 'resolveRecordForItem').mockResolvedValue({ action: 'readonly', record });
    renderPage();

    expect(await screen.findByRole('button', { name: 'Print Data Record' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Print Certificate' })).toBeTruthy();
  });

  it('voided: neither data record button, the one grey line', async () => {
    const recordId = await recordAt('committed');
    renderPage();
    expect(await screen.findByRole('button', { name: 'Print Data Record' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Void Record' }));
    fireEvent.change(screen.getByPlaceholderText(/Test record created while building the system/), {
      target: { value: 'Test record, not a real calibration' },
    });
    const voidButtons = screen.getAllByRole('button', { name: 'Void Record' });
    fireEvent.click(voidButtons[voidButtons.length - 1]);

    await waitFor(() => expect(storedRecord(recordId).status).toBe('voided'));
    expect(await screen.findAllByTestId('voided-no-print')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Print Data Record' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Preview Data Record (Draft)' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Print Certificate' })).toBeNull();
  });

  it('the data record picker offers only data record, global and blank-scope templates', async () => {
    await recordAt('committed');
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Print Data Record' }));

    expect(await screen.findByText('Force data record')).toBeTruthy();
    expect(screen.getByText('Showing Calibration data record (Record) templates and templates not yet assigned')).toBeTruthy();
    expect(pickerNames()).toEqual(['Force data record', 'Other data record', 'Global form', 'Legacy form']);
  });

  it('the certificate picker never offers a data record template', async () => {
    await recordAt('committed');
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Print Certificate' }));

    expect(await screen.findByText('Force certificate')).toBeTruthy();
    expect(screen.getByText('Showing Calibration certificate (Record) templates and templates not yet assigned')).toBeTruthy();
    expect(pickerNames()).toEqual(['Force certificate', 'Global form', 'Legacy form']);
  });
});

// ── The generator, data record ──────────────────────────────────────────────

const recordOf = (status: CalibrationRecord['status']) =>
  ({ id: 'rec-1', recordNumber: 'R-001', status }) as CalibrationRecord;

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

const DATA_PREVIEW = 'Data Record Preview';

describe('Phase 54B — a Reviewed data record locks its layout', () => {
  it('first print: picker → PDF → lock (data record only) → only then the preview; then the layout line', async () => {
    mocks.auth.isAdmin = false;
    const lock = deferred<typeof LOCK_D1>();
    mocks.dataRecord.lockOnFirstFinalPrint.mockReturnValue(lock.promise);
    render(<TemplateBasedRecordPdfGenerator record={recordOf('reviewed')} document="dataRecord" />);
    await waitFor(() => expect(mocks.dataRecord.getLayout).toHaveBeenCalledWith('rec-1'));

    fireEvent.click(screen.getByRole('button', { name: 'Print Data Record' }));
    fireEvent.click(await screen.findByText('Force data record'));

    await waitFor(() => expect(mocks.dataRecord.lockOnFirstFinalPrint).toHaveBeenCalledTimes(1));
    const [lockedRecord, lockedTemplate] = mocks.dataRecord.lockOnFirstFinalPrint.mock.calls[0];
    expect(lockedRecord).toMatchObject({ id: 'rec-1', status: 'reviewed' });
    expect(lockedTemplate).toBe(DATA_TEMPLATE);
    expect(mocks.generatePdfBlob).toHaveBeenCalledTimes(1);
    expect(mocks.generatePdfBlob.mock.calls[0][2]).toEqual({ continueWithNA: false, document: 'dataRecord' });
    expect(screen.queryByTitle(DATA_PREVIEW)).toBeNull();
    expect(screen.getByText('Locking data record layout…')).toBeTruthy();

    mocks.dataRecord.getLayout.mockResolvedValue(LOCK_D1);
    await act(async () => lock.resolve(LOCK_D1));
    expect(await screen.findByTitle(DATA_PREVIEW)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Change Template' })).toBeNull();
    const box = await screen.findByTestId('data-record-layout');
    await waitFor(() => expect(box.textContent).toContain('Data record layout: Force data record · Version 2'));
    expect(screen.queryByTestId('certificate-layout')).toBeNull();
    // The certificate's lock was never touched.
    for (const fn of Object.values(mocks.certificate)) expect(fn).not.toHaveBeenCalled();
  });

  it('second print: the lock is used, no picker, no lock call', async () => {
    mocks.dataRecord.getLayout.mockResolvedValue(LOCK_D1);
    mocks.dataRecord.resolveLockedTemplate.mockResolvedValue(DATA_TEMPLATE);
    render(<TemplateBasedRecordPdfGenerator record={recordOf('reviewed')} document="dataRecord" />);
    await screen.findByText('Data record layout: Force data record · Version 2');

    fireEvent.click(screen.getByRole('button', { name: 'Print Data Record' }));
    expect(await screen.findByTitle(DATA_PREVIEW)).toBeTruthy();
    expect(mocks.dataRecord.resolveLockedTemplate).toHaveBeenCalledWith(LOCK_D1);
    expect(mocks.getAllTemplates).not.toHaveBeenCalled();
    expect(screen.queryByText('Showing Calibration data record (Record) templates and templates not yet assigned')).toBeNull();
    expect(mocks.dataRecord.lockOnFirstFinalPrint).not.toHaveBeenCalled();
    expect(mocks.generatePdfBlob.mock.calls[0][0]).toBe(DATA_TEMPLATE);
  });

  it('someone else locked it first → no preview, the data record message', async () => {
    mocks.dataRecord.lockOnFirstFinalPrint.mockResolvedValue({
      ...LOCK_D1, templateId: 'd2', templateName: 'Other data record', version: 7, setByName: 'Mali',
    });
    render(<TemplateBasedRecordPdfGenerator record={recordOf('reviewed')} document="dataRecord" />);
    fireEvent.click(screen.getByRole('button', { name: 'Print Data Record' }));
    fireEvent.click(await screen.findByText('Force data record'));

    expect(
      await screen.findByText(
        'This data record was just locked to "Other data record" Version 7 by Mali. Press Print Data Record again.',
      ),
    ).toBeTruthy();
    expect(screen.queryByTitle(DATA_PREVIEW)).toBeNull();
  });

  it('"Change layout" is shown to an Admin only; its picker is the data record module', async () => {
    mocks.dataRecord.getLayout.mockResolvedValue(LOCK_D1);
    mocks.auth.isAdmin = false;
    const { unmount } = render(<TemplateBasedRecordPdfGenerator record={recordOf('reviewed')} document="dataRecord" />);
    await screen.findByText('Data record layout: Force data record · Version 2');
    expect(screen.queryByRole('button', { name: 'Change layout' })).toBeNull();
    unmount();

    mocks.auth.isAdmin = true;
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    mocks.dataRecord.changeLayout.mockResolvedValue({ ...LOCK_D1, templateId: 'd2', templateName: 'Other data record', version: 7 });
    render(<TemplateBasedRecordPdfGenerator record={recordOf('reviewed')} document="dataRecord" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Change layout' }));
    expect(await screen.findByText('Showing Calibration data record (Record) templates and templates not yet assigned')).toBeTruthy();
    expect(pickerNames()).toEqual(['Force data record', 'Other data record', 'Global form', 'Legacy form']);
    fireEvent.click(screen.getByText('Other data record'));

    expect(confirm).toHaveBeenCalledWith(
      'Future prints of this data record will use "Other data record" (Version 7) instead of "Force data record" (Version 2). Copies already printed are not changed. Continue?',
    );
    expect(await screen.findByText('Layout changed.')).toBeTruthy();
    expect(mocks.dataRecord.changeLayout).toHaveBeenCalledTimes(1);
    expect(mocks.certificate.changeLayout).not.toHaveBeenCalled();
  });

  it('the download is named for the data record', async () => {
    mocks.dataRecord.getLayout.mockResolvedValue(LOCK_D1);
    mocks.dataRecord.resolveLockedTemplate.mockResolvedValue(DATA_TEMPLATE);
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download);
    });
    render(<TemplateBasedRecordPdfGenerator record={recordOf('approved')} document="dataRecord" />);
    await screen.findByText('Data record layout: Force data record · Version 2');
    fireEvent.click(screen.getByRole('button', { name: 'Print Data Record' }));
    await screen.findByTitle(DATA_PREVIEW);
    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(names).toEqual(['R-001-data-record.pdf']);
  });
});

describe('Phase 54B — the data record draft and the unchanged certificate', () => {
  it('draft: evaluated preview, the data record heading, the draft file name', async () => {
    const draft = recordOf('draft');
    vi.spyOn(calibrationRecordService, 'buildDraftPreview').mockResolvedValue({ record: draft, issues: ['Row 1: X is blank'] });
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download);
    });
    render(<TemplateBasedRecordPdfGenerator record={draft} getDraft={() => draft} document="dataRecord" />);

    fireEvent.click(screen.getByRole('button', { name: 'Preview Data Record (Draft)' }));
    fireEvent.click(await screen.findByText('Force data record'));
    expect(await screen.findByTitle(DATA_PREVIEW)).toBeTruthy();
    const note = screen.getByRole('note');
    expect(within(note).getByText('Draft preview — not the reviewed data record.')).toBeTruthy();
    expect(within(note).getByText('Row 1: X is blank')).toBeTruthy();
    expect(mocks.generatePdfBlob.mock.calls[0][2]).toEqual({ continueWithNA: false, document: 'dataRecord' });
    expect(mocks.dataRecord.getLayout).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(names).toEqual(['rec-1-draft-data-record.pdf']);
  });

  it('certificate (document omitted), reviewed: not final — no lock read, same call as before, certificate texts', async () => {
    render(<TemplateBasedRecordPdfGenerator record={recordOf('reviewed')} />);
    fireEvent.click(screen.getByRole('button', { name: 'Print Certificate' }));
    expect(await screen.findByText('Showing Calibration certificate (Record) templates and templates not yet assigned')).toBeTruthy();
    expect(pickerNames()).toEqual(['Force certificate', 'Global form', 'Legacy form']);
    fireEvent.click(screen.getByText('Force certificate'));

    expect(await screen.findByTitle('Record Certificate Preview')).toBeTruthy();
    expect(mocks.generatePdfBlob.mock.calls[0][2]).toEqual({ continueWithNA: false });
    expect(screen.getByRole('button', { name: 'Change Template' })).toBeTruthy();
    for (const m of [mocks.certificate, mocks.dataRecord]) {
      for (const fn of Object.values(m)) expect(fn).not.toHaveBeenCalled();
    }
  });
});
