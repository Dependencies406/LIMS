/** @vitest-environment jsdom */
/**
 * phase95d2ExcelImportPage.test.tsx
 *
 * Phase 95D2 Task 1 (the gate), on the REAL RecordEntryPage with the real
 * services over the fake Firestore — the harness of
 * phase49f2RecordEntryDirections.test.tsx (copied, that file unchanged). TREB
 * (RecordingGrid; this stand-in keeps the rows it was mounted with, as TREB
 * does), auth, permissions and the PDF button are stood in for, and
 * ExcelImportModal is a stub: "stub import" writes the imported Draft into the
 * store the way saveExcelImport's transaction does (content + excelImports
 * entry), then calls onImported; "stub cancel" calls onCancel.
 *
 * For a template WITHOUT and one WITH directions:
 *   a. rows typed, Import opened before the debounce lands, import saved,
 *      timers well past the debounce: no updateDraftRecord call ever carries
 *      the typed (pre-import) rows;
 *   b. after onImported the record and the Job are read again, the grid gets
 *      the imported rows, no "Unsaved changes found", the local backup is
 *      gone or holds the imported rows;
 *   c. Save Draft and Commit send the imported rows / directions;
 *   d. Cancel releases the hold and autosave saves the typed rows as before;
 *   e. the Import button is absent on a committed record and disabled on a
 *      Draft without excelExport.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { ExcelExportInfo, ExcelImportInfo, RecordDirectionData, RecorderTemplate, RecordRow, RoundEnvironment } from '../../types';

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

// One object for the whole file: loadRecord depends on `currentUser`.
const CURRENT_USER = { uid: 'tech1', displayName: 'Tech One', email: 'tech@lab.test' };
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: CURRENT_USER, isAdmin: false }),
}));

vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

vi.mock('../../components/TemplateBasedRecordPdfGenerator', () => ({
  TemplateBasedRecordPdfGenerator: () => null,
}));

vi.mock('../../modules/recorder/components/RecordingGrid', async () => {
  const ReactModule = await import('react');
  const RecordingGrid = ReactModule.forwardRef(function RecordingGridStandIn(props: any, ref) {
    // Like the real grid (RecordingGrid.tsx header: "`rows` is read only at
    // mount time"), the stand-in shows the rows it was MOUNTED with, so a new
    // `rows` prop reaches it only through a remount.
    const [mountRows] = ReactModule.useState(() => props.rows);
    const [results, setResults] = ReactModule.useState<Array<Record<string, { value: unknown }>>>([]);
    ReactModule.useImperativeHandle(ref, () => ({
      updateComputedValues: (rowResults: Array<Record<string, { value: unknown }>>) => setResults(rowResults),
      updateSummaryValues: () => {},
      addRow: () => {},
      deleteSelectedRow: () => {},
      scrollToSection: () => {},
      updateHeaders: () => {},
    }));
    return ReactModule.createElement(
      'div',
      { 'data-testid': 'recording-grid', 'data-rows': JSON.stringify(mountRows), 'data-readonly': String(!!props.isReadOnly) },
      ReactModule.createElement('textarea', {
        'aria-label': 'grid input',
        onChange: (e: any) => props.onRowsChange?.(JSON.parse(e.target.value)),
      }),
      ReactModule.createElement(
        'output',
        { 'data-testid': 'grid-results' },
        JSON.stringify(results.map((row) => Object.fromEntries(Object.entries(row).map(([k, c]) => [k, c.value])))),
      ),
    );
  });
  return { RecordingGrid };
});

// The modal stand-in. `stub.beforeImported` is the test's stand-in for the
// service's save; `stub.callsAtImported` is the updateDraftRecord call count
// at the moment onImported is called.
const stub = vi.hoisted(() => ({
  props: null as any,
  beforeImported: null as null | (() => Promise<void>),
  callsAtImported: -1,
  countCalls: (() => 0) as () => number,
  info: null as any,
}));
vi.mock('../../modules/recorder/components/ExcelImportModal', async () => {
  const ReactModule = await import('react');
  const ExcelImportModal = (props: any) => {
    stub.props = props;
    return ReactModule.createElement(
      'div',
      { 'data-testid': 'excel-import-modal' },
      ReactModule.createElement(
        'button',
        {
          type: 'button',
          onClick: async () => {
            if (stub.beforeImported) await stub.beforeImported();
            stub.callsAtImported = stub.countCalls();
            props.onImported(stub.info);
          },
        },
        'stub import',
      ),
      ReactModule.createElement('button', { type: 'button', onClick: () => props.onCancel() }, 'stub cancel'),
    );
  };
  return { ExcelImportModal, default: ExcelImportModal };
});

import * as firebaseMock from '../../services/firebase';
import RecordEntryPage from '../RecordEntryPage';
import { recorderTemplateService } from '../../services/recorderTemplateService';
import { calibrationRecordService } from '../../services/calibrationRecordService';
import { jobService } from '../../services/jobService';
import { loadLocalDraftBackup } from '../../services/draftRecovery';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const TMP_ID = 'CAL-TMP-001';
const DEBOUNCE_WELL_PAST = 6000;

const IMPORT_INFO: ExcelImportInfo = {
  exportId: 'EXPORT-1',
  importedAt: '2026-12-08T10:00:00.000Z',
  importedBy: 'tech1',
  importedByName: 'Tech One',
  fileName: 'JOB1_SN-1.xlsx',
  storagePath: 'records/REC/excelImports/ABC',
  sha256: 'A'.repeat(64),
  bytes: 1234,
  templateVersion: 1,
  performedBy: 'Somchai',
  recordRemark: '',
  jobItemChanges: [],
};

const TYPED_ROWS: RecordRow[] = [{ M_NOM: 1, M_R: 1.1 }, { M_NOM: 2, M_R: 2.2 }];
const IMPORTED_ROWS: RecordRow[] = [{ M_NOM: 100, M_R: 100.5 }, { M_NOM: 200, M_R: 200.4 }];
const IMPORTED_ENVIRONMENT: RoundEnvironment[] = [{ roundIndex: 1, temperatureC: 23.4 }];

beforeEach(() => {
  store().clear();
  window.localStorage.clear();
  stub.props = null;
  stub.beforeImported = null;
  stub.callsAtImported = -1;
  stub.countCalls = () => 0;
  stub.info = IMPORT_INFO;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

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

function templateInput(withDirections: boolean) {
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
          { id: 'E', label: 'Error', order: 2, type: 'formula', expression: 'M_R - M_NOM' },
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    recordInputs: [
      { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
      { id: 'COMP', label: 'Compression performed', type: 'checkbox' },
    ],
    directions: withDirections
      ? [
          { id: 'T', label: 'Tension', enabledBy: 'TENS' },
          { id: 'C', label: 'Compression', enabledBy: 'COMP' },
        ]
      : [],
    createdBy: 'admin1',
    updatedBy: 'admin1',
  } as unknown as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>;
}

/** A Draft for the item; exported (excelExport set) unless `exported` is false. Returns its id. */
async function seedDraft(withDirections: boolean, exported = true): Promise<string> {
  seedJob();
  const templateId = await recorderTemplateService.createTemplate(templateInput(withDirections));
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  if (withDirections) await calibrationRecordService.updateDraftRecord(recordId, { recordInputs: { TENS: true } });
  if (exported) {
    const info: ExcelExportInfo = {
      exportId: 'EXPORT-1',
      exportedAt: '2026-12-08T09:00:00.000Z',
      exportedBy: 'tech1',
      exportedByName: 'Tech One',
      templateVersion: 1,
      draftFingerprint: 'F'.repeat(64),
      formatVersion: 1,
    };
    await calibrationRecordService.recordExcelExport(recordId, info);
  }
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

function storedRecord(recordId: string): any {
  return store().get(`records/${recordId}`)?.data;
}

/** The grid that holds the rows: the page grid, or direction T's panel grid. */
const gridOf = (withDirections: boolean) =>
  withDirections ? within(screen.getByTestId('direction-panel-T')).getByTestId('recording-grid') : screen.getByTestId('recording-grid');

const typeRows = (withDirections: boolean, rows: unknown[]) =>
  fireEvent.change(within(gridOf(withDirections)).getByLabelText('grid input'), { target: { value: JSON.stringify(rows) } });

const gridRows = (withDirections: boolean) => JSON.parse(gridOf(withDirections).getAttribute('data-rows')!);

/** The rows an updateDraftRecord call carries for the grid under test (undefined when it carries none). */
const rowsOfCall = (withDirections: boolean, call: unknown[]) => {
  const update = call[1] as { rows?: RecordRow[]; directions?: Record<string, RecordDirectionData> };
  return withDirections ? update.directions?.T?.rows : update.rows;
};

async function advance(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
}

/**
 * Writes the imported Draft as saveExcelImport's transaction does: the
 * content through the real updateDraftRecord (draftWriteOf = its update data,
 * 95D1 gate), then the excelImports entry.
 */
function importWrites(recordId: string, withDirections: boolean) {
  return async () => {
    await calibrationRecordService.updateDraftRecord(
      recordId,
      withDirections
        ? { environment: IMPORTED_ENVIRONMENT, directions: { T: { rows: IMPORTED_ROWS } }, environmentInstrumentId: TMP_ID }
        : { rows: IMPORTED_ROWS, environment: IMPORTED_ENVIRONMENT, environmentInstrumentId: TMP_ID },
    );
    const entry = store().get(`records/${recordId}`)!;
    store().set(`records/${recordId}`, { data: { ...entry.data, excelImports: [IMPORT_INFO] }, version: entry.version + 1 });
  };
}

async function openDraftPage(withDirections: boolean, exported = true) {
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['setTimeout', 'clearTimeout'] });
  const recordId = await seedDraft(withDirections, exported);
  renderPage();
  await screen.findByTestId('record-inputs-block');
  if (withDirections) await screen.findByTestId('direction-panel-T');
  else await screen.findByTestId('recording-grid');
  // Let the first autosave after opening land, so the next one is the typed rows.
  await advance(DEBOUNCE_WELL_PAST);
  return recordId;
}

describe.each([
  ['WITHOUT directions', false],
  ['WITH directions', true],
])('Excel import on the record page — template %s', (_name, withDirections) => {
  it('a. a pending autosave of the typed rows is dropped; nothing after onImported carries the pre-import rows', async () => {
    const recordId = await openDraftPage(withDirections);
    const update = vi.spyOn(calibrationRecordService, 'updateDraftRecord');
    stub.countCalls = () => update.mock.calls.length;
    stub.beforeImported = importWrites(recordId, withDirections);

    typeRows(withDirections, TYPED_ROWS);
    await advance(500); // the debounce (1500 ms) has not landed
    fireEvent.click(screen.getByText('Import Excel'));
    await screen.findByTestId('excel-import-modal');
    await advance(DEBOUNCE_WELL_PAST); // held: the pending save was dropped, none runs
    expect(update.mock.calls.some((call) => JSON.stringify(rowsOfCall(withDirections, call)) === JSON.stringify(TYPED_ROWS))).toBe(false);

    fireEvent.click(screen.getByText('stub import'));
    await screen.findByText(
      'Imported JOB1_SN-1.xlsx: the Draft now holds the Excel values. Check the results, then commit as usual.',
    );
    await advance(DEBOUNCE_WELL_PAST);
    await advance(DEBOUNCE_WELL_PAST);

    expect(stub.callsAtImported).toBeGreaterThan(0);
    expect(update.mock.calls.some((call) => JSON.stringify(rowsOfCall(withDirections, call)) === JSON.stringify(TYPED_ROWS))).toBe(false);
    // Every call after onImported that carries rows carries the imported ones.
    for (const call of update.mock.calls.slice(stub.callsAtImported)) {
      const rows = rowsOfCall(withDirections, call);
      if (rows !== undefined) expect(rows).toEqual(IMPORTED_ROWS);
      const environment = (call[1] as { environment?: RoundEnvironment[] }).environment;
      if (environment !== undefined) expect(environment).toEqual(IMPORTED_ENVIRONMENT);
    }
    const stored = storedRecord(recordId);
    expect(withDirections ? stored.directions.T.rows : stored.rows).toEqual(IMPORTED_ROWS);
    expect(stored.environment).toEqual(IMPORTED_ENVIRONMENT);
    expect(screen.queryByTestId('excel-import-modal')).toBeNull();
  });

  it('b. after onImported: record and Job read again, the grid gets the imported rows, no recovery banner, backup gone or imported', async () => {
    const recordId = await openDraftPage(withDirections);
    stub.beforeImported = importWrites(recordId, withDirections);
    typeRows(withDirections, TYPED_ROWS);
    expect(loadLocalDraftBackup(window.localStorage, recordId)).not.toBeNull(); // the typed rows are backed up

    fireEvent.click(screen.getByText('Import Excel'));
    await screen.findByTestId('excel-import-modal');
    const recordReads = vi.spyOn(calibrationRecordService, 'resolveRecordForItem');
    const jobReads = vi.spyOn(jobService, 'getJobById');
    fireEvent.click(screen.getByText('stub import'));
    await screen.findByTestId('excel-import-notice');

    expect(recordReads).toHaveBeenCalledTimes(1);
    expect(jobReads).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(gridRows(withDirections)).toEqual(IMPORTED_ROWS));
    // The live recalculation runs on the imported rows (Error = Reading - Nominal).
    await waitFor(() => {
      const results = JSON.parse(within(gridOf(withDirections)).getByTestId('grid-results').textContent || '[]');
      expect(results.map((r: any) => Math.round(r.M_E * 10) / 10)).toEqual([0.5, 0.4]);
    });
    expect(screen.queryByText('Unsaved changes found')).toBeNull();
    // The environment box shows the imported temperature (re-seeded, not its old draft).
    expect(screen.getByDisplayValue('23.4')).toBeTruthy();
    const backupNow = loadLocalDraftBackup(window.localStorage, recordId);
    if (backupNow) {
      expect(withDirections ? backupNow.directions?.T?.rows : backupNow.rows).toEqual(IMPORTED_ROWS);
      expect(backupNow.environment).toEqual(IMPORTED_ENVIRONMENT);
    }
    await advance(DEBOUNCE_WELL_PAST);
    const backupLater = loadLocalDraftBackup(window.localStorage, recordId)!;
    expect(withDirections ? backupLater.directions?.T?.rows : backupLater.rows).toEqual(IMPORTED_ROWS);
  });

  it('c. after onImported, Save Draft and Commit send the imported rows and environment', async () => {
    const recordId = await openDraftPage(withDirections);
    stub.beforeImported = importWrites(recordId, withDirections);
    typeRows(withDirections, TYPED_ROWS);
    fireEvent.click(screen.getByText('Import Excel'));
    fireEvent.click(await screen.findByText('stub import'));
    await screen.findByTestId('excel-import-notice');

    const update = vi.spyOn(calibrationRecordService, 'updateDraftRecord');
    const saveDraft = screen.getByText('Save Draft') as HTMLButtonElement;
    expect(saveDraft.disabled).toBe(false);
    fireEvent.click(saveDraft);
    await waitFor(() => expect(update).toHaveBeenCalled());
    const saved = update.mock.calls[update.mock.calls.length - 1];
    expect(rowsOfCall(withDirections, saved)).toEqual(IMPORTED_ROWS);
    expect((saved[1] as any).environment).toEqual(IMPORTED_ENVIRONMENT);

    update.mockClear();
    const commit = vi.spyOn(calibrationRecordService, 'commitRecord');
    const commitButton = screen.getByText('Commit') as HTMLButtonElement;
    await waitFor(() => expect(commitButton.disabled).toBe(false));
    fireEvent.click(commitButton);
    await waitFor(() => expect(commit).toHaveBeenCalled());
    const beforeCommit = update.mock.calls[0];
    expect(rowsOfCall(withDirections, beforeCommit)).toEqual(IMPORTED_ROWS);
    expect((beforeCommit[1] as any).environment).toEqual(IMPORTED_ENVIRONMENT);
  });

  it('d. Cancel releases the hold: autosave saves the typed rows as before', async () => {
    const recordId = await openDraftPage(withDirections);
    const update = vi.spyOn(calibrationRecordService, 'updateDraftRecord');
    typeRows(withDirections, TYPED_ROWS);
    fireEvent.click(screen.getByText('Import Excel'));
    await screen.findByTestId('excel-import-modal');
    await advance(DEBOUNCE_WELL_PAST);
    expect(update).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('stub cancel'));
    expect(screen.queryByTestId('excel-import-modal')).toBeNull();
    await advance(DEBOUNCE_WELL_PAST);
    await waitFor(() => expect(update).toHaveBeenCalled());
    expect(rowsOfCall(withDirections, update.mock.calls[update.mock.calls.length - 1])).toEqual(TYPED_ROWS);
    await waitFor(() => {
      const stored = storedRecord(recordId);
      expect(withDirections ? stored.directions.T.rows : stored.rows).toEqual(TYPED_ROWS);
    });
  });

  it('e. the button: enabled on an exported Draft (lists and user passed), disabled without excelExport, absent once committed', async () => {
    await openDraftPage(withDirections);
    const button = screen.getByText('Import Excel') as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    fireEvent.click(button);
    await screen.findByTestId('excel-import-modal');
    expect(stub.props.user).toEqual({ uid: 'tech1', name: 'Tech One' });
    expect(stub.props.lists.template.directions ?? []).toHaveLength(withDirections ? 2 : 0);
    expect(Object.keys(stub.props.lists).sort()).toEqual(['recordStandardEquipment', 'standardOptions', 'temperatureInstruments', 'template']);
    expect(stub.props.lists.temperatureInstruments.map((eq: any) => eq.id)).toEqual([TMP_ID]);
    expect(typeof stub.props.recordId).toBe('string');
  });
});

describe('the Import Excel button outside an exported Draft', () => {
  it('is disabled, with the reason, on a Draft that was never exported', async () => {
    await openDraftPage(false, false);
    const button = screen.getByText('Import Excel') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('title')).toBe('Export first: only a file exported from this record can be imported.');
  });

  it('is absent on a committed record', async () => {
    const recordId = await seedDraft(false);
    await calibrationRecordService.updateDraftRecord(recordId, {
      rows: IMPORTED_ROWS,
      environment: [{ roundIndex: 1, temperatureC: 21 }],
      environmentInstrumentId: TMP_ID,
    });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    renderPage();
    await screen.findByText('Committed');
    expect(screen.queryByText('Import Excel')).toBeNull();
    expect(screen.queryByText('Export Excel')).toBeNull();
  });
});

describe('Task 3: the "Excel imports" list on the page', () => {
  it('shows on a committed record that has imports', async () => {
    const recordId = await seedDraft(false);
    await calibrationRecordService.updateDraftRecord(recordId, {
      rows: IMPORTED_ROWS,
      environment: [{ roundIndex: 1, temperatureC: 21 }],
      environmentInstrumentId: TMP_ID,
    });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const entry = store().get(`records/${recordId}`)!;
    store().set(`records/${recordId}`, { data: { ...entry.data, excelImports: [IMPORT_INFO] }, version: entry.version + 1 });
    renderPage();
    await screen.findByText('Committed');
    const list = screen.getByTestId('excel-imports');
    expect(within(list).getByText('Excel imports')).toBeTruthy();
    expect(within(list).getByTestId('excel-import-file').textContent).toBe('File: JOB1_SN-1.xlsx');
    expect(within(list).getByTestId('excel-import-performed-by').textContent).toBe('Performed by: Somchai');
  });

  it('is absent on a Draft without imports, and shows the new entry after an import', async () => {
    const recordId = await openDraftPage(false);
    expect(screen.queryByTestId('excel-imports')).toBeNull();
    stub.beforeImported = importWrites(recordId, false);
    fireEvent.click(screen.getByText('Import Excel'));
    fireEvent.click(await screen.findByText('stub import'));
    await screen.findByTestId('excel-import-notice');
    expect(within(screen.getByTestId('excel-imports')).getByTestId('excel-import-file').textContent).toBe('File: JOB1_SN-1.xlsx');
  });
});
