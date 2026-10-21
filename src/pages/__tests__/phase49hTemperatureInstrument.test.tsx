/** @vitest-environment jsdom */
/**
 * phase49hTemperatureInstrument.test.tsx
 *
 * Phase 49H Task 3, on the REAL RecordEntryPage with the real services over
 * the fake Firestore — the same stand-ins as phase49g2RecordDirectionInputs
 * (RecordingGrid, auth, permissions, the PDF button).
 *
 * Covers: the "Temperature instrument" select lists only TMP items; choosing
 * saves the id at once and survives a reload; "— select —" clears it; an
 * overdue or not-in-service device shows a warning (never blocks); Commit with
 * no pick shows the H2 issue; a committed record shows the frozen text and no
 * select; a template with roundCount 0 shows no picker.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecorderTemplate } from '../../types';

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

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'CTM Job',
      customerName: 'Acme Labs',
      startDate: '2026-01-01',
      assignedStaff: 'Tech One', // Phase 54A (owner pre-approval 2026-10-20)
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
}

function seedEquipment(id: string, data: Record<string, unknown>) {
  store().set(`equipmentControl/${id}`, {
    data: { serialNumber: `SN-${id}`, status: 'active', requiresCalibration: true, ...data },
    version: 0,
  });
}

/** Two thermometers and a force device; only the thermometers may be picked. */
function seedDevices(overrides: Record<string, Record<string, unknown>> = {}) {
  seedEquipment('CAL-TMP-002', { name: 'Thermometer B', category: 'TMP', nextCalibrationDate: '2099-01-01', ...overrides['CAL-TMP-002'] });
  seedEquipment('CAL-TMP-001', { name: 'Thermometer A', category: 'TMP', nextCalibrationDate: '2099-01-01', capacity: '0-50 °C', ...overrides['CAL-TMP-001'] });
  seedEquipment('CAL-FRC-003', { name: 'Load cell', category: 'FRC', isReferenceStandard: true, nextCalibrationDate: '2099-01-01' });
}

function templateInput() {
  return {
    name: 'test',
    equipmentTypeId: EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 1,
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
    createdBy: 'admin1',
    updatedBy: 'admin1',
  } as unknown as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>;
}

async function seed(): Promise<string> {
  seedJob();
  const id = await recorderTemplateService.createTemplate(templateInput());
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

const picker = () => screen.findByLabelText('Temperature instrument') as Promise<HTMLSelectElement>;
const optionTexts = (select: HTMLSelectElement) => Array.from(select.options).map((o) => o.textContent);

describe('Temperature instrument picker (Phase 49H)', () => {
  it('lists only TMP items, by id, after an empty "— select —"', async () => {
    seedDevices();
    await seed();
    renderPage();
    const select = await picker();
    await waitFor(() => expect(select.options).toHaveLength(3));
    expect(optionTexts(select)).toEqual(['— select —', 'CAL-TMP-001 — Thermometer A', 'CAL-TMP-002 — Thermometer B']);
    expect(select.value).toBe('');
  });

  it('choosing saves the id at once, survives a reload, and "— select —" clears it', async () => {
    seedDevices();
    await seed();
    renderPage();
    const select = await picker();
    await waitFor(() => expect(select.options).toHaveLength(3));

    fireEvent.change(select, { target: { value: 'CAL-TMP-002' } });
    await waitFor(() => expect(storedRecord().environmentInstrumentId).toBe('CAL-TMP-002'));

    cleanup();
    renderPage();
    const reloaded = await picker();
    await waitFor(() => expect(reloaded.value).toBe('CAL-TMP-002'));

    fireEvent.change(reloaded, { target: { value: '' } });
    await waitFor(() => expect(storedRecord().environmentInstrumentId).toBe(''));
    const recordKey = [...store().keys()].find((key) => key.startsWith('records/'))!;
    const reread = await calibrationRecordService.getRecordById(recordKey.slice('records/'.length));
    expect(reread!.environmentInstrumentId).toBeUndefined();
  });

  it('an overdue device shows the due-date warning; a device not in service shows the status warning', async () => {
    seedDevices({
      'CAL-TMP-001': { nextCalibrationDate: '2020-01-01' },
      'CAL-TMP-002': { status: 'out_of_service' },
    });
    await seed();
    renderPage();
    const select = await picker();
    await waitFor(() => expect(select.options).toHaveLength(3));
    expect(screen.queryByTestId('temperature-instrument-warnings')).toBeNull();

    fireEvent.change(select, { target: { value: 'CAL-TMP-001' } });
    const warnings = await screen.findByTestId('temperature-instrument-warnings');
    expect(warnings.textContent).toContain('CAL-TMP-001 — Thermometer A was due for recalibration on');

    fireEvent.change(select, { target: { value: 'CAL-TMP-002' } });
    await waitFor(() =>
      expect(screen.getByTestId('temperature-instrument-warnings').textContent).toContain(
        'CAL-TMP-002 — Thermometer B is "Out of Service" in Equipment Control',
      ),
    );
    // Warn, never block: the pick is saved anyway.
    await waitFor(() => expect(storedRecord().environmentInstrumentId).toBe('CAL-TMP-002'));
  });

  it('Commit with no pick (temperature filled) is refused with the H2 issue on screen', async () => {
    seedDevices();
    await seed();
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    await calibrationRecordService.updateDraftRecord(recordId, {
      rows: [{ M_NOM: 10, M_R: 10.1 }],
      environment: [{ roundIndex: 1, temperatureC: 21 }],
    });
    renderPage();
    await picker();

    const commit = screen.getByRole('button', { name: 'Commit' });
    expect((commit as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(commit);
    expect(await screen.findByText('Environment: Temperature instrument has not been selected.')).toBeTruthy();
    expect(storedRecord().status).toBe('draft');
  });

  it('a committed record shows the frozen instrument as text, with no select', async () => {
    seedDevices();
    await seed();
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    await calibrationRecordService.updateDraftRecord(recordId, {
      rows: [{ M_NOM: 10, M_R: 10.1 }],
      environment: [{ roundIndex: 1, temperatureC: 21 }],
      environmentInstrumentId: 'CAL-TMP-001',
    });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    // A later edit to the device must not reach the committed record's screen.
    store().get('equipmentControl/CAL-TMP-001')!.data.name = 'Renamed thermometer';

    renderPage();
    const frozen = await screen.findByTestId('temperature-instrument-frozen');
    expect(frozen.textContent).toBe('CAL-TMP-001 — Thermometer A');
    expect(within(screen.getByTestId('temperature-instrument')).queryByRole('combobox')).toBeNull();
  });

  it('a template with roundCount 0 shows no picker', async () => {
    seedDevices();
    const templateId = await seed();
    // verifyTemplate refuses roundCount 0 at publish, so the pinned snapshot is edited directly.
    store().get(`recorderTemplateVersions/${templateId}_v1`)!.data.snapshot.roundCount = 0;
    renderPage();
    await screen.findByTestId('recording-grid');
    expect(screen.queryByTestId('temperature-instrument')).toBeNull();
    expect(screen.queryByLabelText('Temperature instrument')).toBeNull();
  });
});
