/** @vitest-environment jsdom */
/**
 * phase67aRecordStandardsPage.test.tsx
 *
 * Phase 67A Task 3, on the REAL RecordEntryPage with the real services over
 * the fake Firestore — the same stand-ins as phase49hTemperatureInstrument.
 *
 * Covers: the "Stopwatch" select lists only the entry's categories (ELC);
 * choosing saves `recordStandardIds` at once and survives a reload; "— select —"
 * clears it; an overdue device is listed and shows the due-date warning (never
 * blocks); Commit with no pick shows "Select the Stopwatch before committing.";
 * a committed record shows the frozen device as text; the picker does not
 * depend on roundCount; a template without recordStandards shows no picker.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecorderTemplate, RecordStandardSetting } from '../../types';

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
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
import RecordEntryPage from '../RecordEntryPage';
import { recorderTemplateService } from '../../services/recorderTemplateService';
import { calibrationRecordService } from '../../services/calibrationRecordService';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
  window.localStorage.clear();
});
afterEach(cleanup);

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const STOPWATCH: RecordStandardSetting = { id: 'SW', label: 'Stopwatch', categories: ['ELC'] };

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

function seedEquipment(id: string, data: Record<string, unknown>) {
  store().set(`equipmentControl/${id}`, {
    data: { serialNumber: `SN-${id}`, status: 'active', requiresCalibration: true, ...data },
    version: 0,
  });
}

/** Two stopwatches, a thermometer and a force device; only the stopwatches may be picked for SW. */
function seedDevices(overrides: Record<string, Record<string, unknown>> = {}) {
  seedEquipment('CAL-ELC-002', { name: 'Stopwatch B', category: 'ELC', nextCalibrationDate: '2099-01-01', ...overrides['CAL-ELC-002'] });
  seedEquipment('CAL-ELC-001', { name: 'Stopwatch A', category: 'ELC', nextCalibrationDate: '2099-01-01', ...overrides['CAL-ELC-001'] });
  seedEquipment('CAL-TMP-001', { name: 'Thermometer A', category: 'TMP', nextCalibrationDate: '2099-01-01' });
  seedEquipment('CAL-FRC-003', { name: 'Load cell', category: 'FRC', isReferenceStandard: true, nextCalibrationDate: '2099-01-01' });
}

function templateInput(recordStandards: RecordStandardSetting[] | undefined) {
  return {
    name: 'test',
    equipmentTypeId: EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['SPD'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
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
    ...(recordStandards !== undefined ? { recordStandards } : {}),
    createdBy: 'admin1',
    updatedBy: 'admin1',
  } as unknown as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>;
}

/** `null` = a template without recordStandards (an explicit undefined would take the default). */
async function seed(recordStandards: RecordStandardSetting[] | null = [STOPWATCH]): Promise<string> {
  seedJob();
  const id = await recorderTemplateService.createTemplate(templateInput(recordStandards ?? undefined));
  await recorderTemplateService.publishTemplate(id, 'admin1');
  return id;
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

function storedRecord(): any {
  const entry = [...store().entries()].find(([key]) => key.startsWith('records/'));
  return entry?.[1].data;
}

const picker = () => screen.findByLabelText('Stopwatch') as Promise<HTMLSelectElement>;
const optionTexts = (select: HTMLSelectElement) => Array.from(select.options).map((o) => o.textContent);

describe('Per-record standard picker (Phase 67A)', () => {
  it('lists only the entry\'s category (ELC), by id; the thermometer list is unchanged', async () => {
    seedDevices();
    await seed();
    renderPage();
    const select = await picker();
    await waitFor(() => expect(select.options).toHaveLength(3));
    expect(optionTexts(select)).toEqual(['— select —', 'CAL-ELC-001 — Stopwatch A', 'CAL-ELC-002 — Stopwatch B']);
    expect(select.value).toBe('');

    const thermometer = (await screen.findByLabelText('Temperature instrument')) as HTMLSelectElement;
    await waitFor(() => expect(thermometer.options).toHaveLength(2));
    expect(optionTexts(thermometer)).toEqual(['— select —', 'CAL-TMP-001 — Thermometer A']);
  });

  it('choosing saves the pick at once, survives a reload, and "— select —" clears it', async () => {
    seedDevices();
    await seed();
    renderPage();
    const select = await picker();
    await waitFor(() => expect(select.options).toHaveLength(3));

    fireEvent.change(select, { target: { value: 'CAL-ELC-002' } });
    await waitFor(() => expect(storedRecord().recordStandardIds).toEqual({ SW: 'CAL-ELC-002' }));

    cleanup();
    renderPage();
    const reloaded = await picker();
    await waitFor(() => expect(reloaded.value).toBe('CAL-ELC-002'));

    fireEvent.change(reloaded, { target: { value: '' } });
    await waitFor(() => expect(storedRecord().recordStandardIds).toEqual({ SW: '' }));
  });

  it('an overdue stopwatch is listed, shows the due-date warning, and is saved anyway', async () => {
    seedDevices({ 'CAL-ELC-001': { status: 'overdue', nextCalibrationDate: '2020-01-01' } });
    await seed();
    renderPage();
    const select = await picker();
    await waitFor(() => expect(select.options).toHaveLength(3));
    expect(optionTexts(select)).toContain('CAL-ELC-001 — Stopwatch A');
    expect(screen.queryByTestId('record-standard-warnings-SW')).toBeNull();

    fireEvent.change(select, { target: { value: 'CAL-ELC-001' } });
    const warnings = await screen.findByTestId('record-standard-warnings-SW');
    expect(warnings.textContent).toContain('CAL-ELC-001 — Stopwatch A was due for recalibration on');
    await waitFor(() => expect(storedRecord().recordStandardIds).toEqual({ SW: 'CAL-ELC-001' }));
  });

  it('Commit with no stopwatch is refused with "Select the Stopwatch before committing."', async () => {
    seedDevices();
    await seed();
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    await calibrationRecordService.updateDraftRecord(recordId, {
      rows: [{ M_NOM: 10, M_R: 10.1 }],
      environment: [{ roundIndex: 1, temperatureC: 21 }],
      environmentInstrumentId: 'CAL-TMP-001',
    });
    renderPage();
    await picker();

    fireEvent.click(screen.getByRole('button', { name: 'Commit' }));
    expect(await screen.findByText('Select the Stopwatch before committing.')).toBeTruthy();
    expect(storedRecord().status).toBe('draft');
  });

  it('a committed record shows the frozen stopwatch as text, with no select', async () => {
    seedDevices();
    await seed();
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    await calibrationRecordService.updateDraftRecord(recordId, {
      rows: [{ M_NOM: 10, M_R: 10.1 }],
      environment: [{ roundIndex: 1, temperatureC: 21 }],
      environmentInstrumentId: 'CAL-TMP-001',
      recordStandardIds: { SW: 'CAL-ELC-001' },
    });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    store().get('equipmentControl/CAL-ELC-001')!.data.name = 'Renamed stopwatch';

    renderPage();
    const frozen = await screen.findByTestId('record-standard-frozen-SW');
    expect(frozen.textContent).toBe('CAL-ELC-001 — Stopwatch A');
    expect(within(screen.getByTestId('record-standard-SW')).queryByRole('combobox')).toBeNull();
  });

  it('is shown even when the template has roundCount 0 (not tied to the thermometer)', async () => {
    seedDevices();
    const templateId = await seed();
    store().get(`recorderTemplateVersions/${templateId}_v1`)!.data.snapshot.roundCount = 0;
    renderPage();
    const select = await picker();
    await waitFor(() => expect(select.options).toHaveLength(3));
    expect(screen.queryByTestId('temperature-instrument')).toBeNull();
  });

  it('a template without recordStandards shows no Stopwatch box', async () => {
    seedDevices();
    await seed(null);
    renderPage();
    await screen.findByLabelText('Temperature instrument');
    expect(screen.queryByLabelText('Stopwatch')).toBeNull();
    expect(screen.queryByTestId('record-standard-SW')).toBeNull();
  });
});
