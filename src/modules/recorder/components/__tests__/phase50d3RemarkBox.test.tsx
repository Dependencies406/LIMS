/** @vitest-environment jsdom */
/**
 * phase50d3RemarkBox.test.tsx
 *
 * Phase 50D3 Task 4 — the free Remark box under a direction's input boxes.
 * The stand-ins are phase50d2CertificateTextScreens.test.tsx's: the fake
 * Firestore (writes spied), auth, permissions, the PDF button and
 * RecordingGrid (TREB needs a real browser).
 *
 *   - the box shows only when a text block reads REMARK
 *   - typing patches without saving; blur saves (DirectionPanel's onPatch, and
 *     the record page's draft in Firestore)
 *   - read-only shows the frozen remark, or "—"
 *   - Test Data "Show certificate text" shows "Remark:  <typed>" for the
 *     ticked direction, with no grid filled; cleared, the line is empty with
 *     no marker; nothing is written
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecordDirectionData, RecorderTemplate, ReportBlock } from '../../../../types';

vi.mock('../../../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../../../services/__tests__/fakeFirestore');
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
vi.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: CURRENT_USER, isAdmin: false }),
}));

vi.mock('../../../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

vi.mock('../../../../components/TemplateBasedRecordPdfGenerator', () => ({
  TemplateBasedRecordPdfGenerator: () => null,
}));

// phase50d2CertificateTextScreens.test.tsx's grid stand-in.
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

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;
const WRITE_FUNCTIONS = ['setDoc', 'updateDoc', 'addDoc', 'deleteDoc', 'writeBatch', 'runTransaction'] as const;

beforeEach(() => {
  store().clear();
  window.localStorage.clear();
  vi.clearAllMocks();
});
afterEach(cleanup);

const textBlock = (text: string, id = 'REM'): ReportBlock => ({
  id,
  label: 'Remark sentence',
  order: 0,
  kind: 'text',
  columns: [],
  defaultRowCount: 0,
  text,
});

const REM_TEXT = '{"Remark:  " if REMARK != "" else ""}{REMARK}';
const LABEL = 'Remark (prints on the certificate)';

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';

/** phase50d2CertificateTextScreens.test.tsx's small template with two directions. */
function templateInput(reportBlocks: ReportBlock[]) {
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
    summaryFields: [{ id: 'N', label: 'Points', type: 'number', expression: 'col_count(M_NOM)' }],
    customFunctions: [],
    recordInputs: [
      { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
      { id: 'COMP', label: 'Compression performed', type: 'checkbox' },
    ],
    directions: [
      { id: 'T', label: 'Tension', enabledBy: 'TENS' },
      { id: 'C', label: 'Compression', enabledBy: 'COMP' },
    ],
    reportBlocks,
    createdBy: 'admin1',
    updatedBy: 'admin1',
  } as unknown as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>;
}

function template(reportBlocks: ReportBlock[]): RecorderTemplate {
  return {
    ...(templateInput(reportBlocks) as object),
    id: 'tpl',
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as RecorderTemplate;
}

// ── DirectionPanel on its own ───────────────────────────────────────────────

function renderPanel(options: { reportBlocks: ReportBlock[]; data?: RecordDirectionData; isReadOnly?: boolean }) {
  const onPatch = vi.fn();
  const tpl = template(options.reportBlocks);
  render(
    <DirectionPanel
      direction={tpl.directions![0]}
      template={tpl}
      data={options.data ?? { rows: [] }}
      recordId="r1"
      recordStatus={options.isReadOnly ? 'committed' : 'draft'}
      isReadOnly={options.isReadOnly ?? false}
      environment={[]}
      jobResolution="0.01"
      jobUnit="kN"
      directionIdsKey="T,C"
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
      onPatch={onPatch}
    />,
  );
  return onPatch;
}

describe('DirectionPanel: the Remark box', () => {
  it('shows only when a text block reads REMARK', () => {
    renderPanel({ reportBlocks: [textBlock(REM_TEXT)] });
    const box = screen.getByTestId('direction-remark-T');
    expect(within(box).getByText(LABEL)).toBeTruthy();
    const grey = within(box).getByText('REMARK');
    expect(grey.className).toContain('text-gray-400');
    expect(grey.className).toContain('font-mono');
    const textarea = within(box).getByLabelText('Tension remark') as HTMLTextAreaElement;
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea.rows).toBe(2);
    cleanup();

    renderPanel({ reportBlocks: [textBlock('{DIR_NAME}: {FIXED(SUMMARY_N, 0)}')] });
    expect(screen.queryByTestId('direction-remark-T')).toBeNull();
    cleanup();

    renderPanel({ reportBlocks: [] });
    expect(screen.queryByTestId('direction-remark-T')).toBeNull();
    expect(screen.queryByText(LABEL)).toBeNull();
  });

  it('typing patches without saving; clearing removes the key; blur saves', () => {
    const onPatch = renderPanel({ reportBlocks: [textBlock(REM_TEXT)], data: { rows: [], remark: 'Grip' } });
    const textarea = screen.getByLabelText('Tension remark') as HTMLTextAreaElement;
    expect(textarea.value).toBe('Grip');

    fireEvent.change(textarea, { target: { value: 'Grip replaced.\nเปลี่ยนปากจับ' } });
    expect(onPatch).toHaveBeenLastCalledWith('T', { remark: 'Grip replaced.\nเปลี่ยนปากจับ' }, false);

    fireEvent.change(textarea, { target: { value: '' } });
    expect(onPatch).toHaveBeenLastCalledWith('T', { remark: undefined }, false);
    expect(onPatch.mock.calls.every(([, , persist]) => persist === false)).toBe(true);

    fireEvent.blur(textarea);
    expect(onPatch).toHaveBeenLastCalledWith('T', {}, true);
  });

  it('read-only shows the frozen remark, or "—"', () => {
    renderPanel({ reportBlocks: [textBlock(REM_TEXT)], data: { rows: [], remark: 'Grip replaced.' }, isReadOnly: true });
    expect(screen.getByTestId('frozen-remark-T').textContent).toBe('Grip replaced.');
    expect(screen.queryByLabelText('Tension remark')).toBeNull();
    cleanup();

    renderPanel({ reportBlocks: [textBlock(REM_TEXT)], isReadOnly: true });
    expect(screen.getByTestId('frozen-remark-T').textContent).toBe('—');
  });
});

// ── The record page: blur saves the draft ───────────────────────────────────

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'CTM Job',
      customerName: 'Acme Labs',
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

describe('record page: the remark is saved on blur', () => {
  it('typed into the Tension box, it reaches the draft only after blur, as typed', async () => {
    seedJob();
    const templateId = await recorderTemplateService.createTemplate(templateInput([textBlock(REM_TEXT)]));
    await recorderTemplateService.publishTemplate(templateId, 'admin1');
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    await calibrationRecordService.updateDraftRecord(recordId, { recordInputs: { TENS: true } });

    render(
      <MemoryRouter initialEntries={[`/jobs/${JOB_ID}/items/${ITEM_ID}/record`]}>
        <Routes>
          <Route path="/jobs/:jobId/items/:itemId/record" element={<RecordEntryPage />} />
        </Routes>
      </MemoryRouter>,
    );
    const textarea = (await screen.findByLabelText('Tension remark')) as HTMLTextAreaElement;
    const stored = () => store().get(`records/${recordId}`)!.data;

    fireEvent.change(textarea, { target: { value: ' Grip\nreplaced. ' } });
    expect(textarea.value).toBe(' Grip\nreplaced. ');
    expect(stored().directions?.T?.remark).toBeUndefined();

    fireEvent.blur(textarea);
    await waitFor(() => expect(stored().directions.T.remark).toBe(' Grip\nreplaced. '));
  });
});

// ── Test Data ───────────────────────────────────────────────────────────────

const tick = (label: string) => fireEvent.click(screen.getByLabelText(new RegExp(`^${label}`)));

describe('Test Data: the remark in "Show certificate text"', () => {
  it('the owner check: Tension ticked, no grid filled; "Remark:  <typed>", then cleared: empty, no marker; nothing written', async () => {
    render(<TestDataRecordPreview template={template([textBlock(REM_TEXT)])} />);
    await screen.findByTestId('record-inputs-block');
    tick('Tension performed');
    const panel = await screen.findByTestId('direction-panel-T');
    const textarea = within(panel).getByLabelText('Tension remark') as HTMLTextAreaElement;

    fireEvent.change(textarea, { target: { value: 'Grip replaced เปลี่ยนปากจับ' } });
    fireEvent.blur(textarea);
    expect(textarea.value).toBe('Grip replaced เปลี่ยนปากจับ');
    fireEvent.click(screen.getByText('Show certificate text'));
    let line = within(screen.getByTestId('certificate-text-T')).getByTestId('certificate-text-line');
    expect(line.textContent).toBe('REMRemark:  Grip replaced เปลี่ยนปากจับ');
    expect(within(line).queryAllByTestId('certificate-text-marker')).toHaveLength(0);

    fireEvent.change(textarea, { target: { value: '' } });
    fireEvent.click(screen.getByText('Show certificate text'));
    line = within(screen.getByTestId('certificate-text-T')).getByTestId('certificate-text-line');
    expect(line.textContent).toBe('REM');
    expect(within(line).queryAllByTestId('certificate-text-marker')).toHaveLength(0);

    for (const name of WRITE_FUNCTIONS) {
      expect((firebaseMock as any)[name], name).toHaveBeenCalledTimes(0);
    }
  });

  it('a line break typed in the box prints as one space (the commit normaliser)', async () => {
    render(<TestDataRecordPreview template={template([textBlock(REM_TEXT)])} />);
    await screen.findByTestId('record-inputs-block');
    tick('Tension performed');
    const panel = await screen.findByTestId('direction-panel-T');
    fireEvent.change(within(panel).getByLabelText('Tension remark'), { target: { value: '  Grip\nreplaced.  ' } });
    fireEvent.click(screen.getByText('Show certificate text'));
    const line = within(screen.getByTestId('certificate-text-T')).getByTestId('certificate-text-line');
    expect(line.textContent).toBe('REMRemark:  Grip replaced.');
  });

  it('a template whose text block does not read REMARK has no Remark box', async () => {
    render(<TestDataRecordPreview template={template([textBlock('{DIR_NAME}', 'TXT')])} />);
    await screen.findByTestId('record-inputs-block');
    tick('Tension performed');
    const panel = await screen.findByTestId('direction-panel-T');
    expect(within(panel).queryByTestId('direction-remark-T')).toBeNull();
    expect(within(panel).queryByText(LABEL)).toBeNull();
  });
});
