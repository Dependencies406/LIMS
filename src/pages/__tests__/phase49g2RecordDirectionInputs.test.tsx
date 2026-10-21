/** @vitest-environment jsdom */
/**
 * phase49g2RecordDirectionInputs.test.tsx
 *
 * Phase 49G2 Task 3, on the REAL RecordEntryPage with the real services over
 * the fake Firestore — the same stand-ins as phase49f2RecordEntryDirections
 * (RecordingGrid, auth, permissions, the PDF button).
 *
 * Covers: one box per direction input in each panel; typing in Tension's Z1
 * saves only `directions.T.inputs.Z1`; a blank box removes its key; a formula
 * column reads DIR_IN_Z1 (awaiting input while blank, never 0); text that is
 * not a number is marked; a committed record shows the frozen text read-only;
 * a template without directionInputs renders no boxes.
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
      { 'data-testid': 'recording-grid', 'data-rows': JSON.stringify(props.rows), 'data-readonly': String(!!props.isReadOnly) },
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
const TMP_ID = 'CAL-TMP-001';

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
  // Phase 49H: the temperature instrument every draft names (H2).
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
}

function templateInput(withInputs: boolean) {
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
          withInputs
            ? { id: 'Z', label: 'Zeroed', order: 2, type: 'formula', expression: 'M_R - DIR_IN_Z1' }
            : { id: 'K', label: 'Code', order: 2, type: 'formula', expression: '1 if DIR_IS_T == 1 else 2' },
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    recordInputs: [
      { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
      { id: 'COMP', label: 'Compression performed', type: 'checkbox' },
    ],
    directions: [
      { id: 'T', label: 'Tension', enabledBy: 'TENS' },
      { id: 'C', label: 'Compression', enabledBy: 'COMP' },
    ],
    directionInputs: withInputs
      ? [
          { id: 'Z1', label: 'Zero after Run 1' },
          { id: 'Z2', label: 'Zero after Run 2' },
          { id: 'Z3', label: 'Zero after Run 3' },
        ]
      : [],
    createdBy: 'admin1',
    updatedBy: 'admin1',
  } as unknown as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>;
}

async function seed(withInputs: boolean) {
  seedJob();
  const id = await recorderTemplateService.createTemplate(templateInput(withInputs));
  await recorderTemplateService.publishTemplate(id, 'admin1');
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

const panel = (id: string) => screen.getByTestId(`direction-panel-${id}`);
const results = (id: string) => JSON.parse(within(panel(id)).getByTestId('grid-results').textContent || '[]');
const typeRows = (id: string, rows: unknown[]) =>
  fireEvent.change(within(panel(id)).getByLabelText('grid input'), { target: { value: JSON.stringify(rows) } });
const box = (id: string, label: string) => within(panel(id)).getByLabelText(label) as HTMLInputElement;
const typeAndLeave = (input: HTMLInputElement, value: string) => {
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
};

async function openBothDirections(withInputs = true) {
  await seed(withInputs);
  renderPage();
  await screen.findByTestId('record-inputs-block');
  fireEvent.click(screen.getByLabelText('Tension performed'));
  fireEvent.click(screen.getByLabelText('Compression performed'));
  await screen.findByTestId('direction-panel-C');
}

describe('direction input boxes on the record screen', () => {
  it('each panel shows one box per direction input, with its DIR_IN_ name', async () => {
    await openBothDirections();
    for (const [id, label] of [['T', 'Tension'], ['C', 'Compression']]) {
      const inputs = within(panel(id)).getByTestId(`direction-inputs-${id}`);
      expect(within(inputs).getAllByRole('textbox')).toHaveLength(3);
      expect(box(id, `${label} Zero after Run 2`).value).toBe('');
      expect(within(inputs).getByText('DIR_IN_Z3')).toBeTruthy();
    }
  });

  it("typing in Tension's Z1 saves only directions.T.inputs.Z1", async () => {
    await openBothDirections();
    typeAndLeave(box('T', 'Tension Zero after Run 1'), '0.1');
    await waitFor(() => expect(storedRecord().directions.T.inputs).toEqual({ Z1: '0.1' }));
    expect(storedRecord().directions.C.inputs).toBeUndefined();
    expect(box('C', 'Compression Zero after Run 1').value).toBe('');
  });

  it('each direction keeps its own value', async () => {
    await openBothDirections();
    typeAndLeave(box('T', 'Tension Zero after Run 1'), '0.1');
    typeAndLeave(box('C', 'Compression Zero after Run 1'), '0.5');
    await waitFor(() => expect(storedRecord().directions.C.inputs).toEqual({ Z1: '0.5' }));
    expect(storedRecord().directions.T.inputs).toEqual({ Z1: '0.1' });
  });

  it('a blank box removes its key (and the last one removes inputs)', async () => {
    await openBothDirections();
    typeAndLeave(box('T', 'Tension Zero after Run 1'), '0.1');
    typeAndLeave(box('T', 'Tension Zero after Run 2'), '0');
    await waitFor(() => expect(storedRecord().directions.T.inputs).toEqual({ Z1: '0.1', Z2: '0' }));

    typeAndLeave(box('T', 'Tension Zero after Run 1'), '');
    await waitFor(() => expect(storedRecord().directions.T.inputs).toEqual({ Z2: '0' }));

    typeAndLeave(box('T', 'Tension Zero after Run 2'), '');
    await waitFor(() => expect('inputs' in storedRecord().directions.T).toBe(false));
  });

  it('the formula column reads DIR_IN_Z1 of its own direction; blank is awaiting input, never 0', async () => {
    await openBothDirections();
    typeRows('T', [{ M_NOM: 10, M_R: 10.1 }]);
    typeRows('C', [{ M_NOM: 10, M_R: 10.1 }]);
    await waitFor(() => expect(results('T')).toHaveLength(1));
    expect(results('T')[0].M_Z).toBeNull();

    fireEvent.change(box('T', 'Tension Zero after Run 1'), { target: { value: '0.1' } });
    fireEvent.change(box('C', 'Compression Zero after Run 1'), { target: { value: '-0.4' } });
    await waitFor(() => expect(results('T')[0].M_Z).toBeCloseTo(10, 12));
    await waitFor(() => expect(results('C')[0].M_Z).toBeCloseTo(10.5, 12));

    fireEvent.change(box('T', 'Tension Zero after Run 1'), { target: { value: '0' } });
    await waitFor(() => expect(results('T')[0].M_Z).toBe(10.1));
  });

  it('text that is not a number gets a red border and "not a number"', async () => {
    await openBothDirections();
    const input = box('T', 'Tension Zero after Run 1');
    fireEvent.change(input, { target: { value: 'abc' } });
    expect(within(panel('T')).getByText('not a number')).toBeTruthy();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.className).toContain('border-red-500');

    fireEvent.change(input, { target: { value: '' } });
    expect(within(panel('T')).queryByText('not a number')).toBeNull();
    expect(input.getAttribute('aria-invalid')).toBe('false');
  });

  it('a committed record shows the frozen text read-only', async () => {
    await seed(true);
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    await calibrationRecordService.updateDraftRecord(recordId, {
      directions: {
        T: { rows: [{ M_NOM: 10, M_R: 10.1 }], inputs: { Z1: '0.1', Z2: '0', Z3: '-0.02' } },
        C: { rows: [] },
      },
      environment: [{ roundIndex: 1, temperatureC: 21 }],
      recordInputs: { TENS: true, COMP: false },
      environmentInstrumentId: TMP_ID,
    });
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    renderPage();
    await screen.findByTestId('direction-panel-T');
    const inputs = within(panel('T')).getByTestId('direction-inputs-T');
    expect(within(inputs).queryAllByRole('textbox')).toHaveLength(0);
    expect(within(panel('T')).getByTestId('frozen-input-T-Z1').textContent).toBe('0.1');
    expect(within(panel('T')).getByTestId('frozen-input-T-Z2').textContent).toBe('0');
    expect(within(panel('T')).getByTestId('frozen-input-T-Z3').textContent).toBe('-0.02');
    await waitFor(() => expect(results('T')[0].M_Z).toBeCloseTo(10, 12));
  });
});

describe('a direction template WITHOUT directionInputs', () => {
  it('renders no boxes, and calculates as before', async () => {
    await openBothDirections(false);
    expect(screen.queryByTestId('direction-inputs-T')).toBeNull();
    expect(screen.queryByTestId('direction-inputs-C')).toBeNull();
    expect(screen.queryByText(/DIR_IN_/)).toBeNull();
    typeRows('T', [{ M_NOM: 10, M_R: 10.1 }]);
    typeRows('C', [{ M_NOM: 5, M_R: 5 }]);
    await waitFor(() => expect(results('C')).toHaveLength(1));
    expect(results('T')[0].M_K).toBe(1);
    expect(results('C')[0].M_K).toBe(2);
  });
});
