/** @vitest-environment jsdom */
/**
 * phase62WarningDisplay.test.tsx
 *
 * Phase 62 Task 5 — a summary field's warning on screen. The stand-ins are
 * phase50d3RemarkBox.test.tsx's: the fake Firestore, auth, permissions, the
 * PDF button and RecordingGrid (TREB needs a real browser).
 *
 *   - DirectionPanel (as the record page shows it): one amber line, the
 *     direction label in front — drafting and read-only alike
 *   - DirectionPanel as Test Data shows it, and a Force template: no box
 *   - the record page: a draft direction shows it; commit succeeds and the
 *     stored record holds no warning text; the committed record shows it
 *   - the record page without directions: the text alone, no label
 *   - Test Data: no box
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecordDirectionData, RecordRow, RecorderTemplate } from '../../../../types';

vi.mock('../../../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

const CURRENT_USER = { uid: 'tech1', displayName: 'Tech One', email: 'tech@lab.test' };
vi.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: CURRENT_USER, isAdmin: false }),
}));

vi.mock('../../../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

vi.mock('../../../../components/TemplateBasedRecordPdfGenerator', () => ({
  TemplateBasedRecordPdfGenerator: () => null,
}));

// phase50d3RemarkBox.test.tsx's grid stand-in.
vi.mock('../RecordingGrid', async () => {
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
    return ReactModule.createElement(
      'div',
      { 'data-testid': 'recording-grid' },
      ReactModule.createElement('textarea', {
        'aria-label': 'grid input',
        onChange: (e: any) => props.onRowsChange?.(JSON.parse(e.target.value)),
      }),
    );
  });
  return { RecordingGrid };
});

import * as firebaseMock from '../../../../services/firebase';
import RecordEntryPage from '../../../../pages/RecordEntryPage';
import { DirectionPanel } from '../DirectionPanel';
import { TestDataRecordPreview } from '../TestDataRecordPreview';
import { recorderTemplateService } from '../../../../services/recorderTemplateService';
import { calibrationRecordService } from '../../../../services/calibrationRecordService';
import { FORCE_TEMPLATE } from '../../../../services/__tests__/fixtures/forceIso7500Template';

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

const WARNING = '{POINTS_WHERE(M_A, M_LOW)} mm are below the Lower Limit {NUMTEXT(SUMMARY_LL)} mm';
const TEXT = '2, 3 mm are below the Lower Limit 4 mm';
const ROWS: RecordRow[] = [{ M_A: 2 }, { M_A: 3 }, { M_A: 5 }, { M_A: 10 }];

function templateInput(withDirections: boolean) {
  return {
    name: 'test',
    equipmentTypeId: EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 4,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['W'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'M', label: 'Points', order: 0,
        columns: [
          { id: 'A', label: 'Point', order: 0, type: 'number' },
          { id: 'LOW', label: 'Below LL', order: 1, type: 'formula', expression: '1 if M_A < 4 else 0' },
        ],
      },
    ],
    summaryFields: [
      { id: 'LL', label: 'Lower Limit', type: 'number', expression: '4' },
      { id: 'LLW', label: 'Below LL', type: 'number', expression: 'col_max(M_LOW)', warning: WARNING },
    ],
    customFunctions: [],
    recordInputs: [
      { id: 'TENS', label: 'Ascending performed', type: 'checkbox' },
      { id: 'COMP', label: 'Descending performed', type: 'checkbox' },
    ],
    directions: withDirections
      ? [
          { id: 'T', label: 'Ascending', enabledBy: 'TENS' },
          { id: 'C', label: 'Descending', enabledBy: 'COMP' },
        ]
      : [],
    createdBy: 'admin1',
    updatedBy: 'admin1',
  } as unknown as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>;
}

function template(withDirections = true): RecorderTemplate {
  return {
    ...(templateInput(withDirections) as object),
    id: 'tpl',
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as RecorderTemplate;
}

// ── DirectionPanel on its own ───────────────────────────────────────────────

function renderPanel(options: {
  tpl?: RecorderTemplate;
  data?: RecordDirectionData;
  isReadOnly?: boolean;
  showSummaryWarnings?: boolean;
}) {
  const tpl = options.tpl ?? template();
  render(
    <DirectionPanel
      direction={tpl.directions![0]}
      template={tpl}
      data={options.data ?? { rows: ROWS }}
      recordId="r1"
      recordStatus={options.isReadOnly ? 'committed' : 'draft'}
      isReadOnly={options.isReadOnly ?? false}
      environment={[]}
      jobResolution="0.01"
      jobUnit="mm"
      directionIdsKey={tpl.directions!.map((d) => d.id).join(',')}
      tickedRecordInputs="TENS"
      recordCheckboxIdList={['TENS', 'COMP']}
      recordInputs={{ TENS: true }}
      standardsById={{}}
      standardOptions={[]}
      standardSnapshotLabels={{}}
      standardIdentityById={{}}
      traceNames={{}}
      conversionEnabledColumns={new Set()}
      columnUnits={undefined}
      conversionRules={[]}
      resetKey={0}
      onPatch={vi.fn()}
      showSummaryWarnings={options.showSummaryWarnings ?? true}
    />,
  );
}

const lines = (box: HTMLElement) => Array.from(box.querySelectorAll('p')).map((p) => p.textContent);

describe('DirectionPanel: summary-field warnings', () => {
  it('drafting: one amber line, the direction label in front', async () => {
    renderPanel({});
    const box = await screen.findByTestId('summary-warnings');
    expect(lines(box)).toEqual([`Ascending: ${TEXT}`]);
    expect(box.className).toContain('bg-amber-50');
    const p = box.querySelector('p')!;
    expect(p.className).toBe('text-xs text-amber-800');
    expect(within(p).getByText('Ascending:').className).toBe('font-semibold');
  });

  it('read-only (committed): shown too', async () => {
    renderPanel({ isReadOnly: true, data: { rows: ROWS.map((r, i) => ({ ...r, M_LOW: i < 2 ? 1 : 0 })) } });
    const box = await screen.findByTestId('summary-warnings');
    expect(lines(box)).toEqual([`Ascending: ${TEXT}`]);
  });

  it('no point below the limit: no box', async () => {
    renderPanel({ data: { rows: [{ M_A: 4 }, { M_A: 10 }] } });
    await screen.findByTestId('recording-grid');
    expect(screen.queryByTestId('summary-warnings')).toBeNull();
  });

  it('as Test Data shows it (no showSummaryWarnings): no box', async () => {
    renderPanel({ showSummaryWarnings: false });
    await screen.findByTestId('recording-grid');
    expect(screen.queryByTestId('summary-warnings')).toBeNull();
  });

  it('a Force template: no box', async () => {
    renderPanel({ tpl: FORCE_TEMPLATE, data: { rows: [{ M_PT: 2, M_U1: 2.01, M_S1: 2.0 }] } });
    await screen.findAllByTestId('recording-grid');
    expect(screen.queryByTestId('summary-warnings')).toBeNull();
  });
});

// ── The record page ─────────────────────────────────────────────────────────

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Crosshead Job',
      customerName: 'Acme Labs',
      startDate: '2026-01-01',
      assignedStaff: 'Tech One',
      equipment: [
        {
          id: ITEM_ID,
          name: 'Universal Testing Machine',
          serialNumber: 'SN-1',
          resolution: '0.01',
          unit: 'mm',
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

async function seedDraft(withDirections: boolean): Promise<string> {
  seedJob();
  const templateId = await recorderTemplateService.createTemplate(templateInput(withDirections));
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    ...(withDirections ? { directions: { T: { rows: ROWS } }, recordInputs: { TENS: true } } : { rows: ROWS }),
    environment: [{ roundIndex: 1, temperatureC: 21 }],
    environmentInstrumentId: TMP_ID,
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

/** Every key anywhere in a stored document. */
function keysAnywhere(value: unknown, out: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((item) => keysAnywhere(item, out));
  else if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      out.push(key);
      keysAnywhere(item, out);
    }
  }
  return out;
}

describe('record page: summary-field warnings', () => {
  it('a draft direction shows it; commit succeeds and stores no warning text; the committed record shows it', async () => {
    const recordId = await seedDraft(true);

    renderPage();
    const panel = await screen.findByTestId('direction-panel-T');
    await waitFor(() => expect(lines(within(panel).getByTestId('summary-warnings'))).toEqual([`Ascending: ${TEXT}`]));
    cleanup();

    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const stored = store().get(`records/${recordId}`)!.data;
    expect(stored.status).toBe('committed');
    expect(stored.directions.T.summary.LLW).toBe(1);
    const json = JSON.stringify(stored);
    expect(json).not.toContain('below the Lower Limit');
    expect(json).not.toContain('POINTS_WHERE');
    expect(keysAnywhere(stored).filter((key) => /warning/i.test(key))).toEqual([]);

    renderPage();
    const committedPanel = await screen.findByTestId('direction-panel-T');
    await waitFor(() =>
      expect(lines(within(committedPanel).getByTestId('summary-warnings'))).toEqual([`Ascending: ${TEXT}`]),
    );
  });

  it('without directions: the text alone, no label in front', async () => {
    await seedDraft(false);
    renderPage();
    await screen.findByTestId('record-inputs-block');
    await waitFor(() => expect(lines(screen.getByTestId('summary-warnings'))).toEqual([TEXT]));
  });
});

// ── Test Data ───────────────────────────────────────────────────────────────

describe('Test Data: no summary-field warnings', () => {
  it('rows that would warn on the record page show no box', async () => {
    render(<TestDataRecordPreview template={template()} />);
    await screen.findByTestId('record-inputs-block');
    fireEvent.click(screen.getByLabelText(/^Ascending performed/));
    const panel = await screen.findByTestId('direction-panel-T');
    fireEvent.change(within(panel).getByLabelText('grid input'), { target: { value: JSON.stringify(ROWS) } });
    await waitFor(() => expect(within(panel).getByTestId('recording-grid')).toBeTruthy());
    expect(screen.queryByTestId('summary-warnings')).toBeNull();
  });
});
