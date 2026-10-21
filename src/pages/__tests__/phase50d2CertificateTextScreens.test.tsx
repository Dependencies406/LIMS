/** @vitest-environment jsdom */
/**
 * phase50d2CertificateTextScreens.test.tsx
 *
 * Phase 50D2 Task 4, on the REAL screens with the real services over the fake
 * Firestore. A new file on purpose: the existing screen test files are not
 * edited (correction PHASE_50D2_CORRECTION_TEXTS_FIELD.md). The stand-ins are
 * the ones phase49jTestDataRecordPreview.test.tsx uses: the fake Firestore
 * (writes spied), auth, permissions, the PDF button, RecordingGrid (TREB needs
 * a real browser) and the two Tensile standard options of the 49I guide.
 *
 * Record page:
 *   - a committed record shows its frozen sentences in a "Certificate text"
 *     box per direction (heading = label), block id in small grey; without
 *     directions one box, no heading; a draft shows none
 *   - a marker is bold red (text-red-700, font-semibold), never grey
 *   - Approve is disabled with the refusal in red under it, after the
 *     permission reason; without a marker it is enabled
 * Test Data:
 *   - "Show certificate text" shows only for a template with a text block
 *   - the owner check: Force, Tension, the 49I step-10 inputs give
 *     "Tension: 50 kN, r = 0.01 N", and the FIXED(1 / 0, 2) line ends in a
 *     bold red marker; nothing is written to Firestore
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecordDirectionData, RecordRow, RecorderTemplate, ReportBlock } from '../../types';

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

// `position` added by Phase 50E (owner ruling 2026-10-16): a blank Position now
// stops Review and Approve, so this file's user needs one for its own
// assertions about those buttons to still be about what they were about.
const CURRENT_USER = { uid: 'tech1', displayName: 'Tech One', email: 'tech@lab.test', position: 'Metrologist' };
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: CURRENT_USER, isAdmin: false }),
}));

/** Every permission granted unless a test takes them away. */
const permissions = vi.hoisted(() => ({ granted: true }));
vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: permissions.granted, loading: false }),
}));

vi.mock('../../components/TemplateBasedRecordPdfGenerator', () => ({
  TemplateBasedRecordPdfGenerator: () => null,
}));

// The grid stand-in of phase49jTestDataRecordPreview.test.tsx: rows go in
// through a textarea; computed summary values come out as JSON.
vi.mock('../../modules/recorder/components/RecordingGrid', async () => {
  const ReactModule = await import('react');
  const RecordingGrid = ReactModule.forwardRef(function RecordingGridStandIn(props: any, ref) {
    const [summary, setSummary] = ReactModule.useState<Record<string, { value: unknown }>>({});
    ReactModule.useImperativeHandle(ref, () => ({
      updateComputedValues: () => {},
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
        { 'data-testid': 'grid-summary' },
        JSON.stringify(Object.fromEntries(Object.entries(summary).map(([k, c]) => [k, c?.value]))),
      ),
    );
  });
  return { RecordingGrid };
});

// The two Tensile equations of the 49I guide, as live options (as phase49jTestDataRecordPreview.test.tsx).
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
import { calibrationRecordService } from '../../services/calibrationRecordService';
import { makeStandardKey } from '../../services/referenceStandardVariables';
import { EXCEL } from '../../services/__tests__/fixtures/forceIso7500Excel';
import { FORCE_TEMPLATE } from '../../services/__tests__/fixtures/forceIso7500Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;
const WRITE_FUNCTIONS = ['setDoc', 'updateDoc', 'addDoc', 'deleteDoc', 'writeBatch', 'runTransaction'] as const;

beforeEach(() => {
  store().clear();
  window.localStorage.clear();
  vi.clearAllMocks();
  permissions.granted = true;
});
afterEach(cleanup);

const textBlock = (text: string): ReportBlock => ({
  id: 'TXT',
  label: 'Certificate sentence',
  order: 0,
  kind: 'text',
  columns: [],
  defaultRowCount: 0,
  text,
});

const isGrey = (element: HTMLElement) => element.className.includes('text-gray-400');
const isLoudRed = (element: HTMLElement) =>
  element.className.includes('text-red-700') && element.className.includes('font-semibold') && !element.className.includes('gray');

// ── The record page ─────────────────────────────────────────────────────────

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
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
}

/** phase49f2RecordEntryDirections.test.tsx's small template, with a summary field and one text block. */
function templateInput(withDirections: boolean, text: string) {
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
    recordInputs: withDirections
      ? [
          { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
          { id: 'COMP', label: 'Compression performed', type: 'checkbox' },
        ]
      : [],
    directions: withDirections
      ? [
          { id: 'T', label: 'Tension', enabledBy: 'TENS' },
          { id: 'C', label: 'Compression', enabledBy: 'COMP' },
        ]
      : [],
    reportBlocks: [textBlock(text)],
    createdBy: 'admin1',
    updatedBy: 'admin1',
  } as unknown as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>;
}

/** Tension: "Tension: 1 points in kN; r = 0.01 kN; 1.00". Compression: the last placeholder divides by 0 (DIR_IS_T is 0). */
const DIRECTION_TEXT = '{DIR_NAME}: {FIXED(SUMMARY_N, 0)} points in {DIR_UNIT}; r = {NUMTEXT(UUC_RES)} {UUC_UNIT}; {FIXED(1 / DIR_IS_T, 2)}';
const MARKER = '[unresolved: FIXED(1 / DIR_IS_T, 2)]';
const REFUSAL = `This record cannot be approved: certificate text could not be filled — Compression: ${MARKER}`;

/** Commits a record through the real services; `reviewed` also reviews it as another user. */
async function committedRecord(options: { withDirections: boolean; text: string; reviewed?: boolean }): Promise<string> {
  seedJob();
  const templateId = await recorderTemplateService.createTemplate(templateInput(options.withDirections, options.text));
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  const environment = [{ roundIndex: 1, temperatureC: 21 }];
  if (options.withDirections) {
    const directions: Record<string, RecordDirectionData> = {
      T: { rows: [{ M_NOM: 10, M_R: 10.1 }], reportUnit: 'kN' },
      C: { rows: [{ M_NOM: 5, M_R: 5 }], reportUnit: 'N' },
    };
    await calibrationRecordService.updateDraftRecord(recordId, {
      directions,
      environment,
      recordInputs: { TENS: true, COMP: true },
      environmentInstrumentId: TMP_ID,
    });
  } else {
    await calibrationRecordService.updateDraftRecord(recordId, {
      rows: [{ M_NOM: 10, M_R: 10.1 }],
      environment,
      environmentInstrumentId: TMP_ID,
      reportUnit: 'kN',
    });
  }
  await calibrationRecordService.commitRecord(recordId, 'tech1');
  if (options.reviewed) {
    await calibrationRecordService.reviewRecord(recordId, { signatureData: 's', signerName: 'Reviewer', signedDate: new Date() }, 'reviewer1');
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

describe('record page: the "Certificate text" box', () => {
  it('a committed record with directions: one box per direction, heading = label, the stored sentence, block id in grey', async () => {
    await committedRecord({ withDirections: true, text: DIRECTION_TEXT });
    renderPage();
    const box = await screen.findByTestId('certificate-text');
    expect(within(box).getByText('Certificate text')).toBeTruthy();

    const tension = within(box).getByTestId('certificate-text-T');
    expect(within(tension).getByText('Tension')).toBeTruthy();
    const [line] = within(tension).getAllByTestId('certificate-text-line');
    expect(line.textContent).toBe('TXTTension: 1 points in kN; r = 0.01 kN; 1.00');
    expect(isGrey(within(line).getByText('TXT'))).toBe(true);
    expect(within(tension).queryAllByTestId('certificate-text-marker')).toHaveLength(0);

    const compression = within(box).getByTestId('certificate-text-C');
    expect(within(compression).getByText('Compression')).toBeTruthy();
    expect(within(compression).getByTestId('certificate-text-line').textContent).toBe(
      `TXTCompression: 1 points in N; r = 0.01 kN; ${MARKER}`,
    );
  });

  it('a marker is bold red, never grey', async () => {
    await committedRecord({ withDirections: true, text: DIRECTION_TEXT });
    renderPage();
    const compression = await screen.findByTestId('certificate-text-C');
    const marker = within(compression).getByTestId('certificate-text-marker');
    expect(marker.textContent).toBe(MARKER);
    expect(isLoudRed(marker)).toBe(true);
  });

  it('without directions: one box, no heading', async () => {
    await committedRecord({ withDirections: false, text: '{FIXED(SUMMARY_N, 0)} points in {DIR_UNIT}; r = {NUMTEXT(UUC_RES)} {UUC_UNIT}' });
    renderPage();
    const box = await screen.findByTestId('certificate-text-record');
    expect(box.querySelectorAll('p.font-semibold')).toHaveLength(0);
    expect(within(box).getByTestId('certificate-text-line').textContent).toBe('TXT1 points in kN; r = 0.01 kN');
  });

  it('a draft shows no box', async () => {
    seedJob();
    const templateId = await recorderTemplateService.createTemplate(templateInput(true, DIRECTION_TEXT));
    await recorderTemplateService.publishTemplate(templateId, 'admin1');
    renderPage();
    await screen.findByTestId('record-inputs-block');
    expect(screen.queryByTestId('certificate-text')).toBeNull();
  });
});

describe('record page: Approve with a marker', () => {
  it('Approve is disabled, and the refusal shows under it in red', async () => {
    await committedRecord({ withDirections: true, text: DIRECTION_TEXT, reviewed: true });
    renderPage();
    const approve = (await screen.findByText('Approve')) as HTMLButtonElement;
    expect(approve.disabled).toBe(true);
    expect(approve.getAttribute('title')).toBe(REFUSAL);
    const reason = screen.getByTestId('approve-text-reason');
    expect(reason.textContent).toBe(REFUSAL);
    expect(reason.className).toContain('text-red-700');
    expect(reason.className).not.toContain('gray');
  });

  it('without permission too: the permission reason first, then the refusal', async () => {
    permissions.granted = false;
    await committedRecord({ withDirections: true, text: DIRECTION_TEXT, reviewed: true });
    renderPage();
    const approve = (await screen.findByText('Approve')) as HTMLButtonElement;
    expect(approve.getAttribute('title')).toBe(`You don't have permission to approve records.\n${REFUSAL}`);
    const lines = [...(approve.parentElement as HTMLElement).querySelectorAll('p')].map((p) => p.textContent);
    expect(lines).toEqual(["You don't have permission to approve records.", REFUSAL]);
  });

  it('no marker: Approve is enabled and no refusal shows', async () => {
    await committedRecord({ withDirections: true, text: '{DIR_NAME}: {FIXED(SUMMARY_N, 0)} points', reviewed: true });
    renderPage();
    const approve = (await screen.findByText('Approve')) as HTMLButtonElement;
    expect(approve.disabled).toBe(false);
    expect(screen.queryByTestId('approve-text-reason')).toBeNull();
    expect(within(screen.getByTestId('certificate-text-T')).getByTestId('certificate-text-line').textContent).toBe('TXTTension: 1 points');
  });
});

// ── Test Data ───────────────────────────────────────────────────────────────

/** The owner check's sentence (PHASE_50D2_CORRECTION_TEXTS_FIELD.md, step 1). */
const OWNER_TEXT = '{DIR_NAME}: {NUMTEXT(SUMMARY_FN)} {DIR_UNIT}, r = {NUMTEXT(UUC_RES)} {UUC_UNIT}';

const tension = EXCEL.directions.Tension;
const GUIDE_ROWS = [1, 9] as const; // the 2 kN and 50 kN Tension rows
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

const tick = (label: string) => fireEvent.click(screen.getByLabelText(new RegExp(`^${label}`)));

/** phase49jTestDataRecordPreview.test.tsx's step 10 (the 49I guide), on `template`. */
async function typeGuideStep10(template: RecorderTemplate) {
  render(<TestDataRecordPreview template={template} />);
  await screen.findByTestId('record-inputs-block');
  fireEvent.change(screen.getByLabelText('Job item resolution'), { target: { value: '0.01' } });
  fireEvent.change(screen.getByLabelText('Job item unit'), { target: { value: 'N' } });
  tick('Customer requested reverse run 3′');
  tick('Tension performed');
  const tensionPanel = await screen.findByTestId('direction-panel-T');
  const { start, end } = tension.temperatures_run1_run2_run3_run3prime;
  ['Run 1', 'Run 2', 'Run 3', 'Run 3′'].forEach((run, i) => {
    fireEvent.change(screen.getByLabelText(`Tension ${run} start temperature`), { target: { value: String(start[i]) } });
    fireEvent.change(screen.getByLabelText(`Tension ${run} end temperature`), { target: { value: String(end[i]) } });
  });
  fireEvent.change(within(tensionPanel).getByLabelText('Tension reporting unit'), { target: { value: 'kN' } });
  tension.residualZero.forEach((zero, i) => {
    fireEvent.change(within(tensionPanel).getByLabelText(`Tension Zero after Run ${i + 1}`), { target: { value: String(zero) } });
  });
  fireEvent.change(within(tensionPanel).getByLabelText('grid input'), { target: { value: JSON.stringify(GUIDE_ROWS.map(guideRow)) } });
  await waitFor(() =>
    expect(JSON.parse(within(tensionPanel).getByTestId('grid-summary').textContent || '{}').FN).toBe(50),
  );
}

describe('Test Data: "Show certificate text"', () => {
  it('is not shown for a template with no text block', async () => {
    render(<TestDataRecordPreview template={FORCE_TEMPLATE} />);
    await screen.findByTestId('record-inputs-block');
    tick('Tension performed');
    await screen.findByTestId('direction-panel-T');
    expect(screen.queryByText('Show certificate text')).toBeNull();
  });

  it('owner check step 3: Tension shows "Tension: 50 kN, r = 0.01 N"; nothing is written', async () => {
    await typeGuideStep10({ ...FORCE_TEMPLATE, reportBlocks: [textBlock(OWNER_TEXT)] });
    // Nothing shows until the button is pressed.
    expect(screen.queryByTestId('certificate-text-T')).toBeNull();
    fireEvent.click(screen.getByText('Show certificate text'));
    const box = screen.getByTestId('certificate-text-T');
    expect(within(box).getByText('Tension')).toBeTruthy();
    const line = within(box).getByTestId('certificate-text-line');
    expect(line.textContent).toBe('TXTTension: 50 kN, r = 0.01 N');
    expect(isGrey(within(line).getByText('TXT'))).toBe(true);
    for (const name of WRITE_FUNCTIONS) {
      expect((firebaseMock as any)[name], name).toHaveBeenCalledTimes(0);
    }
  });

  it('owner check step 4: with " {FIXED(1 / 0, 2)}" the line ends in a bold red marker', async () => {
    await typeGuideStep10({ ...FORCE_TEMPLATE, reportBlocks: [textBlock(`${OWNER_TEXT} {FIXED(1 / 0, 2)}`)] });
    fireEvent.click(screen.getByText('Show certificate text'));
    const line = within(screen.getByTestId('certificate-text-T')).getByTestId('certificate-text-line');
    expect(line.textContent).toBe('TXTTension: 50 kN, r = 0.01 N [unresolved: FIXED(1 / 0, 2)]');
    const marker = within(line).getByTestId('certificate-text-marker');
    expect(marker.textContent).toBe('[unresolved: FIXED(1 / 0, 2)]');
    expect(isLoudRed(marker)).toBe(true);
  });

  it('without directions: one list below the grid, filled from the grid and the Job item boxes', async () => {
    const plain = {
      ...(templateInput(false, '{FIXED(SUMMARY_N, 0)} points in {DIR_UNIT}; r = {NUMTEXT(UUC_RES)} {UUC_UNIT}') as object),
      id: 'tplPlain',
      status: 'draft',
      version: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as RecorderTemplate;
    render(<TestDataRecordPreview template={plain} />);
    await screen.findByTestId('test-data-record-preview');
    fireEvent.change(screen.getByLabelText('Job item resolution'), { target: { value: '0.5' } });
    fireEvent.change(screen.getByLabelText('Job item unit'), { target: { value: 'N' } });
    fireEvent.change(screen.getByLabelText('Reporting unit'), { target: { value: 'kN' } });
    fireEvent.change(screen.getByLabelText('grid input'), {
      target: { value: JSON.stringify([{ M_NOM: 10, M_R: 10.1 }, { M_NOM: 20, M_R: 20.2 }]) },
    });
    await waitFor(() => expect(JSON.parse(screen.getByTestId('grid-summary').textContent || '{}').N).toBe(2));
    fireEvent.click(screen.getByText('Show certificate text'));
    const box = screen.getByTestId('certificate-text-record');
    expect(box.querySelectorAll('p.font-semibold')).toHaveLength(0);
    expect(within(box).getByTestId('certificate-text-line').textContent).toBe('TXT2 points in kN; r = 0.5 N');
  });
});
