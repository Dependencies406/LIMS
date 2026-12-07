/** @vitest-environment jsdom */
/**
 * phase49jTestDataRecordPreview.test.tsx
 *
 * Phase 49J: the builder's Test Data, laid out like the record page
 * (TestDataRecordPreview), tried with the Force ISO 7500-1 template.
 *   - the real labels show, each with its formula name in small grey text;
 *   - one direction panel per ticked direction (D1);
 *   - the 49I guide's step-10 inputs give the guide's numbers;
 *   - no Firestore write function is called (D3: nothing is saved);
 *   - the real record page shows no ENV_TEMP_, REC_ or column names (owner
 *     ruling 2026-10-11: its DIR_IN_ names, there since 49G2, stay).
 *
 * Same stand-ins as the record-page tests: the fake Firestore, RecordingGrid
 * (TREB needs a real browser), auth, permissions and the PDF button.
 * loadStandardOptions returns the two Tensile equations of the 49I guide.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecordRow, RecorderTemplate } from '../../types';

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
    writeBatch: vi.fn(() => {
      throw new Error('writeBatch is not available in the fake Firestore');
    }),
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

// The grid stand-in: rows go in through a textarea; the raw computed row and
// summary values come out as JSON, as the record-page tests read them.
vi.mock('../../modules/recorder/components/RecordingGrid', async () => {
  const ReactModule = await import('react');
  const RecordingGrid = ReactModule.forwardRef(function RecordingGridStandIn(props: any, ref) {
    const [results, setResults] = ReactModule.useState<Array<Record<string, { value: unknown }>>>([]);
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
        JSON.stringify(results.map((row) => Object.fromEntries(Object.entries(row).map(([k, c]) => [k, c.value])))),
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

// The two Tensile equations of the 49I guide (its step-10 table), as live options.
vi.mock('../../services/referenceStandardOptions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/referenceStandardOptions')>();
  const { EXCEL } = await import('../../services/__tests__/fixtures/forceIso7500Excel');
  const { makeStandardKey } = await import('../../services/referenceStandardVariables');
  const options = (['CAL-FRC-003 - Tensile 2-20 kN', 'CAL-FRC-004 - Tensile 10-100 kN'] as const).map((name) => {
    const s = EXCEL.standards[name];
    const equationId = s.equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const descending = [s.C3, s.C2, s.C1, s.C0];
    return {
      key: makeStandardKey(s.equipmentId, equationId),
      label: `${s.equipmentId} — ${s.equation}`,
      equipment: {
        id: s.equipmentId,
        name: `Load cell ${s.equipmentId}`,
        category: 'FRC',
        status: 'active',
        isReferenceStandard: true,
        nextCalibrationDate: '2099-01-01',
      },
      equation: {
        id: equationId,
        name: s.equation,
        inputUnit: s.inputUnit,
        outputUnit: s.outputUnit,
        degree: 3,
        coefficients: descending.map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
      },
      constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 },
    };
  });
  return { ...actual, loadStandardOptions: vi.fn(async () => options) };
});

import * as firebaseMock from '../../services/firebase';
import RecordEntryPage from '../RecordEntryPage';
import { TestDataRecordPreview } from '../../modules/recorder/components/TestDataRecordPreview';
import { recorderTemplateService } from '../../services/recorderTemplateService';
import { formatColumnValueForDisplay } from '../../services/recordingGridDocument';
import { makeStandardKey } from '../../services/referenceStandardVariables';
import { EXCEL } from '../../services/__tests__/fixtures/forceIso7500Excel';
import { FORCE_COLUMNS, FORCE_TEMPLATE } from '../../services/__tests__/fixtures/forceIso7500Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;
const WRITE_FUNCTIONS = ['setDoc', 'updateDoc', 'addDoc', 'deleteDoc', 'writeBatch', 'runTransaction'] as const;

beforeEach(() => {
  store().clear();
  window.localStorage.clear();
  vi.clearAllMocks();
});
afterEach(cleanup);

async function renderTestData() {
  render(<TestDataRecordPreview template={FORCE_TEMPLATE} />);
  await screen.findByTestId('record-inputs-block');
}

const tick = (label: string) => fireEvent.click(screen.getByLabelText(new RegExp(`^${label}`)));
const panel = (id: string) => screen.getByTestId(`direction-panel-${id}`);
const isGrey = (element: HTMLElement) => element.className.includes('text-gray-400');

describe('Test Data: the real labels, each with its formula name in grey (D2)', () => {
  it('"Tension Run 1 start" shows ENV_TEMP_R1 under it', async () => {
    await renderTestData();
    const header = screen.getByText('Tension Run 1 start').closest('th') as HTMLElement;
    const name = within(header).getByText('ENV_TEMP_R1');
    expect(isGrey(name)).toBe(true);
  });

  it('"Customer requested reverse run 3′" shows REC_REV under it', async () => {
    await renderTestData();
    const label = screen.getByText('Customer requested reverse run 3′').closest('label') as HTMLElement;
    const name = within(label).getByText('REC_REV');
    expect(isGrey(name)).toBe(true);
  });

  it('"Zero after Run 1" shows DIR_IN_Z1 next to it, in the Tension panel', async () => {
    await renderTestData();
    tick('Tension performed');
    const inputs = within(await screen.findByTestId('direction-panel-T')).getByTestId('direction-inputs-T');
    const box = within(inputs).getByText('Zero after Run 1').parentElement as HTMLElement;
    const name = within(box).getByText('DIR_IN_Z1');
    expect(isGrey(name)).toBe(true);
  });

  it('every column name shows in grey on the key line above the grid, with its heading', async () => {
    await renderTestData();
    tick('Tension performed');
    await screen.findByTestId('direction-panel-T');
    const key = screen.getByTestId('variable-name-key');
    expect(isGrey(within(key).getByText('Columns:', { exact: false }).closest('p') as HTMLElement)).toBe(true);
    for (const column of FORCE_COLUMNS) expect(within(key).getByText(`M_${column.id}`)).toBeTruthy();
    expect(within(key).getByText('UUC Run 1', { exact: false })).toBeTruthy();
    expect(within(key).getByText('SUMMARY_FN')).toBeTruthy();
  });
});

describe('Test Data: one panel per ticked direction (D1)', () => {
  it('none ticked: the record page message; TENS and COMP: two panels; untick COMP: one', async () => {
    await renderTestData();
    expect(screen.getByTestId('no-direction-ticked').textContent).toContain('Tension performed, Compression performed');
    expect(screen.queryByLabelText('Preview as direction')).toBeNull();

    tick('Tension performed');
    tick('Compression performed');
    await screen.findByTestId('direction-panel-C');
    expect(screen.getByTestId('direction-panel-T')).toBeTruthy();
    expect(screen.queryByTestId('no-direction-ticked')).toBeNull();

    tick('Compression performed');
    await waitFor(() => expect(screen.queryByTestId('direction-panel-C')).toBeNull());
    expect(screen.getByTestId('direction-panel-T')).toBeTruthy();
  });

  it('Compression rounds are grey and disabled until COMP is ticked', async () => {
    await renderTestData();
    tick('Tension performed');
    const compression = screen.getByLabelText('Compression Run 1 start temperature') as HTMLInputElement;
    expect(compression.disabled).toBe(true);
    expect((screen.getByLabelText('Tension Run 1 start temperature') as HTMLInputElement).disabled).toBe(false);
    // Run 3′ needs TENS and REV.
    expect((screen.getByLabelText('Tension Run 3′ start temperature') as HTMLInputElement).disabled).toBe(true);
    tick('Customer requested reverse run 3′');
    expect((screen.getByLabelText('Tension Run 3′ start temperature') as HTMLInputElement).disabled).toBe(false);
  });
});

// ── The 49I guide's step 10, typed into the new screen ─────────────────────

const tension = EXCEL.directions.Tension;
const GUIDE_ROWS = [1, 9] as const; // the 2 kN and 50 kN Tension rows
const GUIDE_ROW_2KN = { F1: '1.9996', Q1: '0.0191', CLS: '0.5', URES: '0.0003', U: '0.2013', CMC: '0.21', REPU: '0.21' };
const GUIDE_SUMMARY = { FN: '50', F0: '0.06', CLS: '2', LLV: '0.001' };
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

function guideRow(index: number): RecordRow {
  const { input } = tension.rows[index];
  const standard = EXCEL.standards[input.STD as keyof typeof EXCEL.standards];
  const row: RecordRow = {
    M_STD: makeStandardKey(standard.equipmentId, standard.equation.toLowerCase().replace(/[^a-z0-9]+/g, '-')),
  };
  for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
  return row;
}

async function typeGuideStep10() {
  await renderTestData();
  // Job item (for testing): 0.01 / N.
  fireEvent.change(screen.getByLabelText('Job item resolution'), { target: { value: '0.01' } });
  fireEvent.change(screen.getByLabelText('Job item unit'), { target: { value: 'N' } });
  // REV, and TENS to show the Tension panel (it replaces "Preview as direction: T").
  tick('Customer requested reverse run 3′');
  tick('Tension performed');
  const tensionPanel = await screen.findByTestId('direction-panel-T');
  // R1–R8.
  const { start, end } = tension.temperatures_run1_run2_run3_run3prime;
  const runNames = ['Run 1', 'Run 2', 'Run 3', 'Run 3′'];
  runNames.forEach((run, i) => {
    fireEvent.change(screen.getByLabelText(`Tension ${run} start temperature`), { target: { value: String(start[i]) } });
    fireEvent.change(screen.getByLabelText(`Tension ${run} end temperature`), { target: { value: String(end[i]) } });
  });
  // The Tension panel: reporting unit kN, Z1–Z3, then the 2 kN row and, after "+ Add Row", the 50 kN row.
  fireEvent.change(within(tensionPanel).getByLabelText('Tension reporting unit'), { target: { value: 'kN' } });
  tension.residualZero.forEach((zero, i) => {
    fireEvent.change(within(tensionPanel).getByLabelText(`Tension Zero after Run ${i + 1}`), { target: { value: String(zero) } });
  });
  expect(JSON.parse(within(tensionPanel).getByTestId('recording-grid').getAttribute('data-rows') || '[]')).toEqual([{}, {}, {}, {}, {}]);
  const rows = GUIDE_ROWS.map(guideRow);
  fireEvent.change(within(tensionPanel).getByLabelText('grid input'), { target: { value: JSON.stringify(rows) } });
  return tensionPanel;
}

describe("Test Data: the 49I guide's step-10 inputs give the guide's numbers", () => {
  it('2 kN row: F1 1.9996, Q1 0.0191, CLS 0.5, URES 0.0003, U 0.2013, CMC 0.21, REPU 0.21', async () => {
    const tensionPanel = await typeGuideStep10();
    const shown = (key: string, value: unknown) =>
      formatColumnValueForDisplay(value as number | string | null, FORCE_COLUMNS.find((c) => c.id === key)!);
    await waitFor(() => {
      const results = JSON.parse(within(tensionPanel).getByTestId('grid-results').textContent || '[]');
      for (const [key, text] of Object.entries(GUIDE_ROW_2KN)) {
        expect(shown(key, results[0]?.[`M_${key}`]), key).toBe(text);
      }
    });
  });

  it('summary: FN 50, F0 0.06, CLS 2, LLV 0.001', async () => {
    const tensionPanel = await typeGuideStep10();
    await waitFor(() => {
      const summary = JSON.parse(within(tensionPanel).getByTestId('grid-summary').textContent || '{}');
      for (const [id, text] of Object.entries(GUIDE_SUMMARY)) expect(String(summary[id]), id).toBe(text);
    });
  });

  it('no Firestore write function is called while using Test Data (D3)', async () => {
    const tensionPanel = await typeGuideStep10();
    await waitFor(() =>
      expect(JSON.parse(within(tensionPanel).getByTestId('grid-summary').textContent || '{}').FN).toBe(50),
    );
    // Leave a direction input box and a text field, which save on the record page.
    fireEvent.blur(within(tensionPanel).getByLabelText('Tension Zero after Run 1'));
    fireEvent.blur(within(tensionPanel).getByLabelText('Tension resolution'));
    tick('Tension performed');
    for (const name of WRITE_FUNCTIONS) {
      expect((firebaseMock as any)[name], name).toHaveBeenCalledTimes(0);
    }
  });
});

// ── The real record page shows none of the Test Data names ────────────────

describe('the real record page shows no ENV_TEMP_, REC_ or column variable names', () => {
  it('Force template draft, TENS and REV ticked', async () => {
    store().set('jobs/job1', {
      data: {
        jobId: 'job1',
        title: 'Force Job',
        customerName: 'Acme Labs',
        equipment: [
          {
            id: 'item1',
            name: 'Universal Testing Machine',
            serialNumber: 'SN-1',
            resolution: '0.01',
            unit: 'N',
            certificateNumber: '',
            equipmentTypeId: 'eqtype1',
          },
        ],
      },
      version: 0,
    });
    const { id: _id, createdAt: _c, updatedAt: _u, status: _s, version: _v, ...input } = FORCE_TEMPLATE;
    const templateId = await recorderTemplateService.createTemplate({
      ...input,
      equipmentTypeId: 'eqtype1',
    } as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>);
    await recorderTemplateService.publishTemplate(templateId, 'admin1');

    render(
      <MemoryRouter initialEntries={['/jobs/job1/items/item1/record']}>
        <Routes>
          <Route path="/jobs/:jobId/items/:itemId/record" element={<RecordEntryPage />} />
        </Routes>
      </MemoryRouter>,
    );
    await screen.findByTestId('record-inputs-block');
    tick('Customer requested reverse run 3′');
    tick('Tension performed');
    await screen.findByTestId('direction-panel-T');

    // The same labels as Test Data…
    expect(screen.getByText('Tension Run 1 start')).toBeTruthy();
    expect(screen.getByText('Customer requested reverse run 3′')).toBeTruthy();
    // …without their names.
    expect(screen.queryAllByText(/ENV_TEMP_R\d+/)).toHaveLength(0);
    expect(screen.queryAllByText(/REC_[A-Z0-9]+/)).toHaveLength(0);
    expect(screen.queryAllByText(/^M_[A-Z0-9]+$/)).toHaveLength(0);
    expect(screen.queryAllByText(/SUMMARY_[A-Z0-9]+/)).toHaveLength(0);
    expect(screen.queryByTestId('variable-name-key')).toBeNull();
    // Its round labels keep the short R1 (Phase 49E), and DIR_IN_ stays (Phase 49G2, owner ruling).
    const header = screen.getByText('Tension Run 1 start').closest('th') as HTMLElement;
    expect(within(header).getByText('R1')).toBeTruthy();
    expect(within(panel('T')).getByText('DIR_IN_Z1')).toBeTruthy();
    // Control for the D3 test above: the same spies do see the record page's own writes.
    const writes = WRITE_FUNCTIONS.reduce((sum, name) => sum + (firebaseMock as any)[name].mock.calls.length, 0);
    expect(writes).toBeGreaterThan(0);
  });
});
