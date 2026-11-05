/** @vitest-environment jsdom */
/**
 * phase63aReportUnitBox.test.tsx
 *
 * Phase 63A Task 4b and 4c: the Reporting unit box shows only for a template
 * that reads the reporting unit (templateUsesReportUnit).
 *   b. DirectionPanel: Force → the select is there (drafting, in Test Data) and
 *      the stored unit reads as text (read-only); Crosshead → no label, no
 *      select, drafting or read-only.
 *   c. The no-direction box of TestDataRecordPreview and of RecordEntryPage:
 *      shown for a template using REPORT_TO_N, hidden for one that does not.
 *
 * Same stand-ins as the record-page tests (phase49f2, phase49j): the fake
 * Firestore, RecordingGrid (TREB needs a real browser), auth, permissions and
 * the PDF button.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecordDirectionData, RecorderTemplate } from '../../types';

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
    ReactModule.useImperativeHandle(ref, () => ({
      updateComputedValues: () => {},
      updateSummaryValues: () => {},
      addRow: () => {},
      deleteSelectedRow: () => {},
      scrollToSection: () => {},
      updateHeaders: () => {},
    }));
    return ReactModule.createElement('div', { 'data-testid': 'recording-grid', 'data-readonly': String(!!props.isReadOnly) });
  });
  return { RecordingGrid };
});

import * as firebaseMock from '../../services/firebase';
import RecordEntryPage from '../RecordEntryPage';
import { DirectionPanel } from '../../modules/recorder/components/DirectionPanel';
import { TestDataRecordPreview } from '../../modules/recorder/components/TestDataRecordPreview';
import { recorderTemplateService } from '../../services/recorderTemplateService';
import { FORCE_TEMPLATE } from '../../services/__tests__/fixtures/forceIso7500Template';
import { CROSSHEAD_TEMPLATE } from '../../services/__tests__/fixtures/crossheadE2309Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
  window.localStorage.clear();
});
afterEach(cleanup);

const tick = (label: string) => fireEvent.click(screen.getByLabelText(new RegExp(`^${label}`)));

// ── b. DirectionPanel ───────────────────────────────────────────────────────

describe('b. DirectionPanel, drafting (Test Data renders the same panel)', () => {
  it('Force: the Tension reporting unit select is there, with the force units', async () => {
    render(<TestDataRecordPreview template={FORCE_TEMPLATE} />);
    await screen.findByTestId('record-inputs-block');
    tick('Tension performed');
    const panel = await screen.findByTestId('direction-panel-T');
    const select = within(panel).getByLabelText('Tension reporting unit') as HTMLSelectElement;
    expect([...select.options].map((o) => o.value)).toContain('kN');
    expect(within(panel).getByText('Reporting unit')).toBeTruthy();
  });

  it('Crosshead: tick Ascending → no Reporting unit label or select', async () => {
    render(<TestDataRecordPreview template={CROSSHEAD_TEMPLATE} />);
    await screen.findByTestId('record-inputs-block');
    tick('Ascending performed');
    const panel = await screen.findByTestId('direction-panel-AS');
    expect(within(panel).queryByText('Reporting unit')).toBeNull();
    expect(within(panel).queryByLabelText('Ascending reporting unit')).toBeNull();
    // The rest of the row is still there.
    expect(within(panel).getByLabelText('Ascending resolution')).toBeTruthy();
  });
});

function renderReadOnlyPanel(template: RecorderTemplate, data: RecordDirectionData) {
  const direction = template.directions![0];
  render(
    <DirectionPanel
      direction={direction}
      template={template}
      data={data}
      recordId="rec1"
      recordStatus="committed"
      isReadOnly
      environment={[]}
      directionIdsKey={(template.directions ?? []).map((d) => d.id).join(',')}
      tickedRecordInputs=""
      recordCheckboxIdList={[]}
      recordInputs={undefined}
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
    />,
  );
  return screen.getByTestId(`direction-panel-${direction.id}`);
}

describe('b. DirectionPanel, read-only', () => {
  it('Force: "Reporting unit" with the stored unit as text, no select', () => {
    const panel = renderReadOnlyPanel(FORCE_TEMPLATE, { rows: [], reportUnit: 'kN' });
    expect(within(panel).getByText('Reporting unit')).toBeTruthy();
    expect(within(panel).getByText('kN', { selector: 'span' })).toBeTruthy();
    expect(within(panel).queryByLabelText('Tension reporting unit')).toBeNull();
  });

  it('Crosshead: no Reporting unit label and no stored-unit text, even if one is stored', () => {
    const panel = renderReadOnlyPanel(CROSSHEAD_TEMPLATE, { rows: [], reportUnit: 'kN' });
    expect(within(panel).queryByText('Reporting unit')).toBeNull();
    expect(within(panel).queryByText('kN', { selector: 'span' })).toBeNull();
  });
});

// ── c. The no-direction box ─────────────────────────────────────────────────

const EQTYPE_ID = 'eqtype1';

/** No directions; with `usesReportUnit` one extra formula column reads REPORT_TO_N. */
function noDirectionInput(usesReportUnit: boolean) {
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
          ...(usesReportUnit
            ? [{ id: 'F', label: 'Reading in N', order: 3, type: 'formula', expression: 'M_R * REPORT_TO_N' }]
            : []),
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    recordInputs: [{ id: 'CHK', label: 'Checked', type: 'checkbox' }],
    directions: [],
    createdBy: 'admin1',
    updatedBy: 'admin1',
  } as unknown as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>;
}

function asTemplate(usesReportUnit: boolean): RecorderTemplate {
  return {
    ...(noDirectionInput(usesReportUnit) as object),
    id: 'tplPlain',
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as RecorderTemplate;
}

describe('c. TestDataRecordPreview, template without directions', () => {
  it('uses REPORT_TO_N → the Reporting unit select is shown', async () => {
    render(<TestDataRecordPreview template={asTemplate(true)} />);
    await screen.findByTestId('test-data-record-preview');
    const select = screen.getByLabelText('Reporting unit') as HTMLSelectElement;
    expect(select.id).toBe('test-data-report-unit');
    expect(screen.getByText('REPORT_TO_N', { selector: 'span' })).toBeTruthy();
  });

  it('does not use it → no Reporting unit label or select', async () => {
    render(<TestDataRecordPreview template={asTemplate(false)} />);
    await screen.findByTestId('test-data-record-preview');
    expect(screen.queryByText('Reporting unit')).toBeNull();
    expect(screen.queryByLabelText('Reporting unit')).toBeNull();
  });
});

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const TMP_ID = 'CAL-TMP-001';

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

async function openDraft(usesReportUnit: boolean) {
  seedJob();
  const id = await recorderTemplateService.createTemplate(noDirectionInput(usesReportUnit));
  await recorderTemplateService.publishTemplate(id, 'admin1');
  render(
    <MemoryRouter initialEntries={[`/jobs/${JOB_ID}/items/${ITEM_ID}/record`]}>
      <Routes>
        <Route path="/jobs/:jobId/items/:itemId/record" element={<RecordEntryPage />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByTestId('record-inputs-block');
}

describe('c. RecordEntryPage, template without directions (draft)', () => {
  it('uses REPORT_TO_N → the Reporting unit select is shown', async () => {
    await openDraft(true);
    const label = screen.getByText('Reporting unit');
    expect(label.parentElement!.querySelector('select')).toBeTruthy();
  });

  it('does not use it → no Reporting unit label or select', async () => {
    await openDraft(false);
    expect(screen.getAllByTestId('recording-grid')).toHaveLength(1);
    expect(screen.queryByText('Reporting unit')).toBeNull();
  });
});
