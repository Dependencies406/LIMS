/** @vitest-environment jsdom */
/**
 * phase49f2RecordEntryDirections.test.tsx
 *
 * Phase 49F2 Task 3/4, on the REAL RecordEntryPage with the real services over
 * the fake Firestore. Only TREB (RecordingGrid), auth, permissions and the PDF
 * button are stood in for. The RecordingGrid stand-in shows the rows it was
 * mounted with (`data-rows`), the computed values the page pushes into it
 * (`grid-results`), and takes typed rows through a textarea.
 *
 * Covers: a template WITHOUT directions renders the page-level grid and no
 * panel; with directions, one panel per ticked box, in template order; the
 * no-direction message and the disabled Commit; DIR_IS_* per panel; unticking
 * hides a panel and keeps its rows in the saved map, ticking brings them
 * back; a unit change in one panel saves only that direction's unit; the
 * override placeholders show the Job values; a committed record shows its
 * committed directions read-only with the frozen values; Restore puts the
 * backup's direction rows back into the grid.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecordDirectionData, RecorderTemplate } from '../../types';

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

// One object for the whole file: loadRecord depends on `currentUser`, so a
// fresh object per render would reload the record on every render.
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
import { saveLocalDraftBackup } from '../../services/draftRecovery';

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
          ...(withDirections
            ? [{ id: 'K', label: 'Code', order: 2, type: 'formula', expression: '1 if DIR_IS_T == 1 else 2' }]
            : [{ id: 'E', label: 'Error', order: 2, type: 'formula', expression: 'M_R - M_NOM' }]),
          // Phase 63A (owner ruling A): the template reads the reporting unit, so the box is shown.
          { id: 'F', label: 'Reading in N', order: 3, type: 'formula', expression: 'M_R * REPORT_TO_N' },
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

async function seed(withDirections: boolean) {
  seedJob();
  const id = await recorderTemplateService.createTemplate(templateInput(withDirections));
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

/** The one record document in the store. */
function storedRecord(): any {
  const entry = [...store().entries()].find(([key]) => key.startsWith('records/'));
  return entry?.[1].data;
}

const panel = (id: string) => screen.getByTestId(`direction-panel-${id}`);
const results = (id: string) => JSON.parse(within(panel(id)).getByTestId('grid-results').textContent || '[]');
const typeRows = (id: string, rows: unknown[]) =>
  fireEvent.change(within(panel(id)).getByLabelText('grid input'), { target: { value: JSON.stringify(rows) } });

async function openDraft(withDirections = true) {
  await seed(withDirections);
  renderPage();
  await screen.findByTestId('record-inputs-block');
}

describe('a template WITHOUT directions — unchanged', () => {
  it('renders the page-level grid and reporting unit, and no direction panel', async () => {
    await openDraft(false);
    expect(screen.getAllByTestId('recording-grid')).toHaveLength(1);
    expect(screen.queryAllByTestId(/^direction-panel-/)).toHaveLength(0);
    expect(screen.queryByTestId('no-direction-ticked')).toBeNull();
    expect(screen.getByText('Reporting unit')).toBeTruthy();
    expect(screen.getByText('View calculation')).toBeTruthy();
    // Commit is not held back by any direction rule.
    expect(screen.getByText('Commit').getAttribute('title')).not.toBe('Tick at least one direction');
  });
});

describe('a template WITH directions', () => {
  it('with no box ticked: no grid, the tick message, and Commit disabled', async () => {
    await openDraft();
    expect(screen.queryAllByTestId('recording-grid')).toHaveLength(0);
    expect(screen.getByTestId('no-direction-ticked').textContent).toBe(
      'Tick a direction above (Tension performed, Compression performed) to start entering points.',
    );
    expect(screen.queryByText('Reporting unit')).toBeNull(); // no page-level picker
    const commit = screen.getByText('Commit') as HTMLButtonElement;
    expect(commit.disabled).toBe(true);
    expect(commit.getAttribute('title')).toBe('Tick at least one direction');
  });

  it('shows one panel per ticked box, in template order', async () => {
    await openDraft();
    fireEvent.click(screen.getByLabelText('Compression performed'));
    await screen.findByTestId('direction-panel-C');
    expect(screen.queryByTestId('direction-panel-T')).toBeNull();

    fireEvent.click(screen.getByLabelText('Tension performed'));
    await screen.findByTestId('direction-panel-T');
    const order = screen.getAllByTestId(/^direction-panel-/).map((el) => el.getAttribute('data-testid'));
    expect(order).toEqual(['direction-panel-T', 'direction-panel-C']);
    expect(screen.queryByTestId('no-direction-ticked')).toBeNull();
    expect(screen.getByText('Commit').getAttribute('title')).not.toBe('Tick at least one direction');
  });

  it('DIR_IS_* differs per panel: the formula gives 1 in Tension and 2 in Compression', async () => {
    await openDraft();
    fireEvent.click(screen.getByLabelText('Tension performed'));
    fireEvent.click(screen.getByLabelText('Compression performed'));
    await screen.findByTestId('direction-panel-C');

    typeRows('T', [{ M_NOM: 10, M_R: 10.1 }, { M_NOM: 20, M_R: 20.2 }]);
    typeRows('C', [{ M_NOM: 5, M_R: 5 }, { M_NOM: 6, M_R: 6 }, { M_NOM: 7, M_R: 7 }]);
    await waitFor(() => expect(results('C')).toHaveLength(3));
    expect(results('T').map((r: any) => r.M_K)).toEqual([1, 1]);
    expect(results('C').map((r: any) => r.M_K)).toEqual([2, 2, 2]);
  });

  it('unticking hides the panel and keeps its rows in the saved map; ticking again brings them back', async () => {
    await openDraft();
    fireEvent.click(screen.getByLabelText('Tension performed'));
    fireEvent.click(screen.getByLabelText('Compression performed'));
    await screen.findByTestId('direction-panel-C');
    const cRows = [{ M_NOM: 5, M_R: 5 }, { M_NOM: 6, M_R: 6 }, { M_NOM: 7, M_R: 7 }];
    typeRows('C', cRows);

    fireEvent.click(screen.getByLabelText('Compression performed'));
    await waitFor(() => expect(screen.queryByTestId('direction-panel-C')).toBeNull());
    await waitFor(() => expect(storedRecord().recordInputs.COMP).toBe(false));
    expect(storedRecord().directions.C.rows).toEqual(cRows);

    fireEvent.click(screen.getByLabelText('Compression performed'));
    await screen.findByTestId('direction-panel-C');
    expect(JSON.parse(within(panel('C')).getByTestId('recording-grid').getAttribute('data-rows')!)).toEqual(cRows);
  });

  it("a unit change in one panel saves only that direction's unit", async () => {
    await openDraft();
    fireEvent.click(screen.getByLabelText('Tension performed'));
    fireEvent.click(screen.getByLabelText('Compression performed'));
    await screen.findByTestId('direction-panel-C');

    fireEvent.change(within(panel('T')).getByLabelText('Tension reporting unit'), { target: { value: 'kN' } });
    await waitFor(() => expect(storedRecord().directions.T.reportUnit).toBe('kN'));
    expect(storedRecord().directions.C.reportUnit).toBeUndefined();
    expect(storedRecord().reportUnit).toBeUndefined(); // never the record-level unit
    expect((within(panel('C')).getByLabelText('Compression reporting unit') as HTMLSelectElement).value).toBe('');
  });

  it('the override placeholders show the Job values; blank stays blank', async () => {
    await openDraft();
    fireEvent.click(screen.getByLabelText('Tension performed'));
    await screen.findByTestId('direction-panel-T');
    const resolution = within(panel('T')).getByLabelText('Tension resolution') as HTMLInputElement;
    const unit = within(panel('T')).getByLabelText('Tension unit') as HTMLInputElement;
    expect(resolution.placeholder).toBe('Job: 0.01');
    expect(unit.placeholder).toBe('Job: kN');
    expect(resolution.value).toBe('');
  });

  it('an override typed in one panel is saved on blur for that direction only', async () => {
    await openDraft();
    fireEvent.click(screen.getByLabelText('Tension performed'));
    fireEvent.click(screen.getByLabelText('Compression performed'));
    await screen.findByTestId('direction-panel-C');

    const resolution = within(panel('C')).getByLabelText('Compression resolution');
    fireEvent.change(resolution, { target: { value: '0.5' } });
    fireEvent.blur(resolution);
    await waitFor(() => expect(storedRecord().directions.C.uucResolution).toBe('0.5'));
    expect(storedRecord().directions.T.uucResolution).toBeUndefined();
  });

  it('a committed record shows its committed directions read-only, with the frozen values', async () => {
    await seed(true);
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    const directions: Record<string, RecordDirectionData> = {
      T: { rows: [{ M_NOM: 10, M_R: 10.1 }], reportUnit: 'kN' },
      C: { rows: [{ M_NOM: 5, M_R: 5 }] },
    };
    await calibrationRecordService.updateDraftRecord(recordId, {
      directions,
      environment: [{ roundIndex: 1, temperatureC: 21 }],
      recordInputs: { TENS: true, COMP: false },
      environmentInstrumentId: TMP_ID,
    });
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    renderPage();
    await screen.findByTestId('direction-panel-T');
    expect(screen.queryByTestId('direction-panel-C')).toBeNull(); // not committed (unticked)
    expect(screen.queryByTestId('no-direction-ticked')).toBeNull();
    expect(within(panel('T')).getByTestId('recording-grid').getAttribute('data-readonly')).toBe('true');
    expect(within(panel('T')).getByTestId('frozen-resolution-T').textContent).toBe('0.01');
    expect(within(panel('T')).getByTestId('frozen-unit-T').textContent).toBe('kN');
    expect(within(panel('T')).queryByLabelText('Tension reporting unit')).toBeNull();
    // The reporting unit and the frozen UUC unit both read kN, as text.
    expect(within(panel('T')).getAllByText('kN', { selector: 'span' })).toHaveLength(2);
    await waitFor(() => expect(results('T').map((r: any) => r.M_K)).toEqual([1]));
  });

  it('Restore puts the backup direction rows back into the grid', async () => {
    await seed(true);
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    await calibrationRecordService.updateDraftRecord(recordId, { recordInputs: { TENS: true } });
    const server = (await calibrationRecordService.getRecordById(recordId))!;
    const backupRows = [{ M_NOM: 99, M_R: 98 }];
    saveLocalDraftBackup(window.localStorage, recordId, server.rows, server.environment, {
      ...server.directions,
      T: { rows: backupRows },
    });

    renderPage();
    fireEvent.click(await screen.findByText('Restore'));
    await waitFor(() =>
      expect(JSON.parse(within(panel('T')).getByTestId('recording-grid').getAttribute('data-rows')!)).toEqual(backupRows),
    );
  });
});
