/** @vitest-environment jsdom */
/**
 * phase67bRecordStandardFormulasPage.test.tsx
 *
 * Phase 67B Task 4, on the REAL RecordEntryPage and TestDataRecordPreview with
 * the real services over the fake Firestore — the same stand-ins as the 67A
 * and 49J page tests (the grid stand-in shows the computed values as JSON).
 *
 * Record page: the picked stopwatch's live constants feed RSTD_SW_K<n>; a red
 * line names the constants the formulas read that the device lacks, also when
 * it has none at all. A committed record: the single grid shows its frozen
 * rows; a direction panel re-evaluates on mount — from the snapshot, never the
 * live constants.
 * Test Data: one Stopwatch picker, its RSTD_ names in grey, the same red line,
 * nothing saved; the Force template shows no box and makes no EXTRA read (its
 * `standard` column's existing load reads the equipment once, as before 67B).
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within, configure } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecorderTemplate, RecordStandardSetting } from '../../types';

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  const fake = createFakeFirestore();
  return {
    ...fake,
    // Every Firestore write, spied, so a test can prove none is called.
    setDoc: vi.fn(fake.setDoc),
    updateDoc: vi.fn(fake.updateDoc),
    addDoc: vi.fn(fake.addDoc),
    deleteDoc: vi.fn(fake.deleteDoc),
    runTransaction: vi.fn(fake.runTransaction),
    auth: {},
    deleteField: () => ({ __deleteField: true }),
  };
});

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

// The 49J grid stand-in: rows in through a textarea, computed values out as JSON.
vi.mock('../../modules/recorder/components/RecordingGrid', async () => {
  const ReactModule = await import('react');
  const RecordingGrid = ReactModule.forwardRef(function RecordingGridStandIn(props: any, ref) {
    const [results, setResults] = ReactModule.useState<Array<Record<string, { value: unknown; error?: { message: string } }>>>([]);
    const [summary, setSummary] = ReactModule.useState<Record<string, { value: unknown }>>({});
    ReactModule.useImperativeHandle(ref, () => ({
      updateComputedValues: (rowResults: Array<Record<string, { value: unknown }>>) => setResults(rowResults),
      updateSummaryValues: (next: Record<string, { value: unknown }>) => setSummary(next),
      addRow: () => {},
      deleteSelectedRow: () => {},
      scrollToSection: () => {},
      updateHeaders: () => {},
    }));
    return ReactModule.createElement(
      'div',
      { 'data-testid': 'recording-grid', 'data-rows': JSON.stringify(props.rows) },
      ReactModule.createElement('textarea', {
        'aria-label': 'grid input',
        onChange: (e: any) => props.onRowsChange?.(JSON.parse(e.target.value)),
      }),
      ReactModule.createElement(
        'output',
        { 'data-testid': 'grid-results' },
        JSON.stringify(
          results.map((row) =>
            Object.fromEntries(Object.entries(row).map(([k, c]) => [k, c.error ? `error: ${c.error.message}` : c.value])),
          ),
        ),
      ),
      ReactModule.createElement(
        'output',
        { 'data-testid': 'grid-summary' },
        JSON.stringify(Object.fromEntries(Object.entries(summary).map(([k, c]) => [k, c?.value]))),
      ),
    );
  });
  return { RecordingGrid };
});

import * as firebaseMock from '../../services/firebase';
import RecordEntryPage from '../RecordEntryPage';
import { TestDataRecordPreview } from '../../modules/recorder/components/TestDataRecordPreview';
import { recorderTemplateService } from '../../services/recorderTemplateService';
import { calibrationRecordService } from '../../services/calibrationRecordService';
import { equipmentControlService } from '../../services/equipmentControlService';
import { FORCE_TEMPLATE } from '../../services/__tests__/fixtures/forceIso7500Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;
const WRITE_FUNCTIONS = ['setDoc', 'updateDoc', 'addDoc', 'deleteDoc', 'runTransaction'] as const;

// Constants are read after the record loads; under a full parallel run that
// can take longer than waitFor's 1 s default.
configure({ asyncUtilTimeout: 10000 });

beforeEach(() => {
  store().clear();
  window.localStorage.clear();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});
afterEach(cleanup);

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const STOPWATCH: RecordStandardSetting = { id: 'SW', label: 'Stopwatch', categories: ['ELC'] };
const SW_CONSTANTS = { k1: 0.0000018, k2: 0.00336, k3: 0.01 };

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'UTM Job',
      customerName: 'Acme Labs',
      startDate: '2026-01-01',
      assignedStaff: 'Tech One',
      equipment: [
        {
          id: ITEM_ID,
          name: 'Universal Testing Machine',
          serialNumber: 'SN-1',
          resolution: '0.01',
          unit: 'mm/min',
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          equipmentTypeId: EQTYPE_ID,
        },
      ],
    },
    version: 0,
  });
}

function seedEquipment(id: string, data: Record<string, unknown>, constants: Record<string, number> = {}) {
  store().set(`equipmentControl/${id}`, {
    data: { serialNumber: `SN-${id}`, status: 'active', requiresCalibration: true, nextCalibrationDate: '2099-01-01', ...data },
    version: 0,
  });
  Object.entries(constants).forEach(([key, value], i) => {
    store().set(`equipmentControl/${id}/constants/${key}`, {
      data: { key, value, createdAt: new Date(2026, 0, 1, 0, 0, i) },
      version: 0,
    });
  });
}

/** Stopwatch A has K1–K3, B only K1–K2, C none; plus a thermometer. */
function seedDevices() {
  seedEquipment('CAL-ELC-001', { name: 'Stopwatch A', category: 'ELC' }, SW_CONSTANTS);
  seedEquipment('CAL-ELC-002', { name: 'Stopwatch B', category: 'ELC' }, { k1: 0.0000018, k2: 0.00336 });
  seedEquipment('CAL-ELC-003', { name: 'Stopwatch C', category: 'ELC' });
  seedEquipment('CAL-TMP-001', { name: 'Thermometer A', category: 'TMP' });
}

/** The stopwatch read in a row (K1), and in a summary field (K3). */
const SECTIONS = [
  {
    id: 'M',
    label: 'Measurements',
    order: 0,
    columns: [
      { id: 'T', label: 'Time', order: 0, type: 'number' },
      { id: 'CAL', label: 'u_cal-t', order: 1, type: 'formula', expression: 'M_T * RSTD_SW_K1' },
    ],
  },
];
const SUMMARY_FIELDS = [{ id: 'RES', label: 'Resolution', type: 'number', expression: 'RSTD_SW_K3 * 3' }];

function speedTemplate(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 'speed',
    name: 'Speed',
    equipmentTypeId: EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['SPD'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: SECTIONS,
    summaryFields: SUMMARY_FIELDS,
    customFunctions: [],
    recordInputs: [{ id: 'ENV', label: 'Temperature recorded', type: 'checkbox' }],
    environmentRounds: [{ label: 'Start', requiredWhen: ['ENV'] }],
    recordStandards: [STOPWATCH],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'admin1',
    updatedBy: 'admin1',
    ...overrides,
  } as unknown as RecorderTemplate;
}

/** The same template with one direction, Tension, ticked by TENS. */
const WITH_DIRECTION: Partial<RecorderTemplate> = {
  recordInputs: [
    { id: 'ENV', label: 'Temperature recorded', type: 'checkbox' },
    { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
  ],
  directions: [{ id: 'T', label: 'Tension', enabledBy: 'TENS' }],
} as Partial<RecorderTemplate>;

async function seedRecord(pick?: string, overrides: Partial<RecorderTemplate> = {}): Promise<string> {
  seedJob();
  const { id: _i, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = speedTemplate(overrides);
  const templateId = await recorderTemplateService.createTemplate(input as any);
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  const hasDirections = (overrides.directions ?? []).length > 0;
  await calibrationRecordService.updateDraftRecord(recordId, {
    ...(hasDirections ? { directions: { T: { rows: [{ M_T: 10 }] } } } : { rows: [{ M_T: 10 }] }),
    environment: [],
    recordInputs: hasDirections ? { ENV: false, TENS: true } : { ENV: false },
    ...(pick ? { recordStandardIds: { SW: pick } } : {}),
  });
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

const gridResults = () => JSON.parse(screen.getByTestId('grid-results').textContent || '[]');
const gridSummary = () => JSON.parse(screen.getByTestId('grid-summary').textContent || '{}');
const picker = () => screen.findByLabelText('Stopwatch') as Promise<HTMLSelectElement>;

// ── Record page ─────────────────────────────────────────────────────────────

describe('Record page (draft): live constants and the red line', () => {
  it('a device with every constant read: values from its live constants, no red line', async () => {
    seedDevices();
    await seedRecord('CAL-ELC-001');
    renderPage();
    await waitFor(() => expect(gridResults()[0]?.M_CAL).toBe(10 * 0.0000018));
    expect(gridSummary().RES).toBe(0.01 * 3);
    expect(screen.queryByTestId('record-standard-missing-constants-SW')).toBeNull();
  });

  it('a device without K3: the red line names it, and the summary is an error (never 0)', async () => {
    seedDevices();
    await seedRecord('CAL-ELC-002');
    renderPage();
    const line = await screen.findByTestId('record-standard-missing-constants-SW');
    expect(line.textContent).toBe("CAL-ELC-002 has no constant K3. Add it on the equipment's Constants tab.");
    expect(line.className).toContain('text-red-600');
    await waitFor(() => expect(gridResults()[0]?.M_CAL).toBe(10 * 0.0000018));
    expect(gridSummary().RES).toBeNull();
  });

  it('a device with NO constants at all is reported too (unlike checkRequiredConstants)', async () => {
    seedDevices();
    await seedRecord('CAL-ELC-003');
    renderPage();
    const line = await screen.findByTestId('record-standard-missing-constants-SW');
    expect(line.textContent).toBe("CAL-ELC-003 has no constants K1, K3. Add them on the equipment's Constants tab.");
    await waitFor(() => expect(gridResults()[0]?.M_CAL).toBe('error: Stopwatch CAL-ELC-003 has no constant K1.'));
  });

  it('nothing picked: cells wait for the stopwatch; picking reads its constants and recalculates', async () => {
    seedDevices();
    await seedRecord();
    renderPage();
    await waitFor(() =>
      expect(gridResults()[0]?.M_CAL).toBe(
        'error: No Stopwatch has been selected for this record yet, so RSTD_SW_K1 has no value.',
      ),
    );
    expect(screen.queryByTestId('record-standard-missing-constants-SW')).toBeNull();

    const select = await picker();
    await waitFor(() => expect(select.options.length).toBe(4));
    fireEvent.change(select, { target: { value: 'CAL-ELC-002' } });
    expect((await screen.findByTestId('record-standard-missing-constants-SW')).textContent).toContain('has no constant K3');
    await waitFor(() => expect(gridResults()[0]?.M_CAL).toBe(10 * 0.0000018));

    fireEvent.change(select, { target: { value: 'CAL-ELC-001' } });
    await waitFor(() => expect(screen.queryByTestId('record-standard-missing-constants-SW')).toBeNull());
    await waitFor(() => expect(gridSummary().RES).toBe(0.01 * 3));
  });
});

describe('Record page (committed): frozen rows, or re-evaluated from the snapshot', () => {
  it('single grid: seeded with the frozen rows; a constant edited after commit changes nothing; no red line', async () => {
    seedDevices();
    const recordId = await seedRecord('CAL-ELC-001');
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    store().get('equipmentControl/CAL-ELC-001/constants/k1')!.data.value = 99;

    renderPage();
    await screen.findByTestId('record-standard-frozen-SW');
    const seeded = JSON.parse(screen.getByTestId('recording-grid').getAttribute('data-rows') || '[]');
    expect(seeded[0].M_CAL).toBe(10 * 0.0000018);
    expect(screen.queryByTestId('record-standard-missing-constants-SW')).toBeNull();
  });

  it('direction panel: re-evaluated on mount from the snapshot, not the live constants', async () => {
    seedDevices();
    const recordId = await seedRecord('CAL-ELC-001', WITH_DIRECTION);
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect(store().get(`records/${recordId}`)!.data.status).toBe('committed');
    // The live constants move, and the frozen row value is tampered with: the
    // panel's numbers can then only come from re-evaluating with the snapshot.
    store().get('equipmentControl/CAL-ELC-001/constants/k1')!.data.value = 99;
    store().get('equipmentControl/CAL-ELC-001/constants/k3')!.data.value = 99;
    store().get(`records/${recordId}`)!.data.directions.T.rows[0].M_CAL = 123;

    renderPage();
    const panel = await screen.findByTestId('direction-panel-T');
    const results = () => JSON.parse(within(panel).getByTestId('grid-results').textContent || '[]');
    const summary = () => JSON.parse(within(panel).getByTestId('grid-summary').textContent || '{}');
    await waitFor(() => expect(results()[0]?.M_CAL).toBe(10 * 0.0000018));
    expect(summary().RES).toBe(0.01 * 3);
  });
});

// ── Test Data ───────────────────────────────────────────────────────────────

async function renderTestData(template: RecorderTemplate) {
  render(<TestDataRecordPreview template={template} />);
  await screen.findByTestId('record-inputs-block');
}

describe('Test Data: the Stopwatch picker (owner rulings 1ก, 2ก)', () => {
  it('lists the ELC devices by id; grey names; picking reads constants and computes; nothing saved', async () => {
    seedDevices();
    await renderTestData(speedTemplate());
    const select = await picker();
    await waitFor(() => expect(select.options.length).toBe(4));
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual([
      '— select —',
      'CAL-ELC-001 — Stopwatch A',
      'CAL-ELC-002 — Stopwatch B',
      'CAL-ELC-003 — Stopwatch C',
    ]);
    const names = screen.getByTestId('test-record-standard-names-SW');
    expect(names.textContent).toBe('RSTD_SW_K1, K2 …');
    expect(names.className).toContain('text-gray-400');

    fireEvent.change(screen.getByLabelText('grid input'), { target: { value: JSON.stringify([{ M_T: 10 }]) } });
    await waitFor(() =>
      expect(gridResults()[0]?.M_CAL).toBe(
        'error: No Stopwatch has been selected for this record yet, so RSTD_SW_K1 has no value.',
      ),
    );

    fireEvent.change(select, { target: { value: 'CAL-ELC-001' } });
    await waitFor(() => expect(screen.getByTestId('test-record-standard-names-SW').textContent).toBe('RSTD_SW_K1, K2, K3'));
    await waitFor(() => expect(gridResults()[0]?.M_CAL).toBe(10 * 0.0000018));
    expect(gridSummary().RES).toBe(0.01 * 3);
    expect(screen.queryByTestId('test-record-standard-missing-constants-SW')).toBeNull();

    for (const name of WRITE_FUNCTIONS) expect((firebaseMock as any)[name]).not.toHaveBeenCalled();
  });

  it('the same red line for a device missing a constant, or with none', async () => {
    seedDevices();
    await renderTestData(speedTemplate());
    const select = await picker();
    await waitFor(() => expect(select.options.length).toBe(4));

    fireEvent.change(select, { target: { value: 'CAL-ELC-002' } });
    expect((await screen.findByTestId('test-record-standard-missing-constants-SW')).textContent).toBe(
      "CAL-ELC-002 has no constant K3. Add it on the equipment's Constants tab.",
    );

    fireEvent.change(select, { target: { value: 'CAL-ELC-003' } });
    await waitFor(() =>
      expect(screen.getByTestId('test-record-standard-missing-constants-SW').textContent).toBe(
        "CAL-ELC-003 has no constants K1, K3. Add them on the equipment's Constants tab.",
      ),
    );
  });

  it('the Force template: no Stopwatch box and no extra read (only its standard column list read)', async () => {
    seedDevices();
    const getAll = vi.spyOn(equipmentControlService, 'getAllEquipment');
    await renderTestData(FORCE_TEMPLATE);
    expect(screen.queryByLabelText('Stopwatch')).toBeNull();
    expect(screen.queryByTestId('test-record-standard-SW')).toBeNull();
    // loadStandardOptions (Force has a `standard` column) reads the list once, as before 67B.
    await waitFor(() => expect(getAll).toHaveBeenCalledTimes(1));
  });

  it('a template with neither a standard column nor recordStandards reads no equipment at all', async () => {
    seedDevices();
    const getAll = vi.spyOn(equipmentControlService, 'getAllEquipment');
    await renderTestData(speedTemplate({ recordStandards: undefined }));
    expect(screen.queryByLabelText('Stopwatch')).toBeNull();
    expect(getAll).not.toHaveBeenCalled();
  });
});
