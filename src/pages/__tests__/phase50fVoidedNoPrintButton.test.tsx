/** @vitest-environment jsdom */
/**
 * phase50fVoidedNoPrintButton.test.tsx
 *
 * Phase 50F Task 3, on the REAL record page with the real services over the
 * fake Firestore. A new file on purpose: existing screen tests are not
 * rewritten for this phase.
 *
 *   - a voided record shows no "Print Certificate" / "Preview Certificate
 *     (Draft)" button, only the grey line "A voided record cannot be printed.";
 *   - an approved record still shows "Print Certificate".
 *
 * The page cannot OPEN a voided record: resolveRecordForItem reads only live
 * records, so a voided one is never what the item route resolves to. The
 * voided state is reached the way the lab reaches it — the page's own Void
 * flow (click "Void Record", give a reason, confirm), after which the page
 * re-reads that same record by id.
 *
 * The stand-ins are the ones phase50eSignOffPosition.test.tsx uses (fake
 * Firestore, auth, permissions, RecordingGrid), except that the PDF button
 * stand-in renders its `trigger`, since the trigger is what this test checks,
 * and the signed-in user is an admin, since only an admin may void.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecorderTemplate } from '../../types';

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  const fake = createFakeFirestore();
  return {
    ...fake,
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

// One stable object: loadRecord depends on currentUser, so a new object per render would reload forever.
const signedIn = vi.hoisted(() => ({
  user: { uid: 'admin1', displayName: 'Ada Admin', email: 'ada@lab.test', position: 'Quality Manager' },
}));
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: signedIn.user, isAdmin: true }),
}));

vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

// Renders the page's trigger button and nothing else — the PDF workflow itself is not under test.
vi.mock('../../components/TemplateBasedRecordPdfGenerator', () => ({
  TemplateBasedRecordPdfGenerator: ({ trigger }: { trigger?: React.ReactNode }) => <>{trigger}</>,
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

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const TMP_ID = 'CAL-TMP-001';

const NO_PRINT_TEXT = 'A voided record cannot be printed.';

beforeEach(() => {
  store().clear();
  window.localStorage.clear();
  vi.clearAllMocks();
});
afterEach(cleanup);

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

function templateInput() {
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
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    recordInputs: [],
    directions: [],
    reportBlocks: [],
    createdBy: 'admin1',
    updatedBy: 'admin1',
  } as unknown as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>;
}

/** A record committed by tech1; `approved` also reviews and approves it as two other people. */
async function committedRecord(options: { approved?: boolean } = {}): Promise<string> {
  seedJob();
  const templateId = await recorderTemplateService.createTemplate(templateInput());
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ M_NOM: 10, M_R: 10.1 }],
    environment: [{ roundIndex: 1, temperatureC: 21 }],
    environmentInstrumentId: TMP_ID,
    reportUnit: 'kN',
  });
  await calibrationRecordService.commitRecord(recordId, 'tech1');
  if (options.approved) {
    await calibrationRecordService.reviewRecord(
      recordId,
      { signatureData: 's', signerName: 'Rita Reviewer', signedDate: new Date(2026, 9, 15), signerPosition: 'Metrologist' },
      'reviewer1',
    );
    await calibrationRecordService.approveRecord(
      recordId,
      { signatureData: 's', signerName: 'Alan Approver', signedDate: new Date(2026, 9, 16), signerPosition: 'Technical Manager' },
      'approver1',
    );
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

const storedRecord = (recordId: string) => store().get(`records/${recordId}`)!.data;

describe('Phase 50F: no print button on a voided record', () => {
  it('after Void, neither print button is shown and the grey line is', async () => {
    const recordId = await committedRecord();
    renderPage();

    // Before voiding, the committed record offers Print Certificate.
    expect(await screen.findByRole('button', { name: 'Print Certificate' })).toBeTruthy();
    expect(screen.queryByTestId('voided-no-print')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Void Record' }));
    fireEvent.change(screen.getByPlaceholderText(/Test record created while building the system/), {
      target: { value: 'Test record, not a real calibration' },
    });
    // Two buttons share the name now: the page's and the modal's confirm (portalled last into body).
    const voidButtons = screen.getAllByRole('button', { name: 'Void Record' });
    fireEvent.click(voidButtons[voidButtons.length - 1]);

    await waitFor(() => expect(storedRecord(recordId).status).toBe('voided'));
    expect((await screen.findByTestId('voided-no-print')).textContent).toBe(NO_PRINT_TEXT);
    expect(screen.queryByRole('button', { name: 'Print Certificate' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Preview Certificate (Draft)' })).toBeNull();
    // The Void button itself is already hidden for voided (unchanged by this phase).
    expect(screen.queryByRole('button', { name: 'Void Record' })).toBeNull();
  });

  it('an approved record still shows Print Certificate, and no grey line', async () => {
    const recordId = await committedRecord({ approved: true });
    expect(storedRecord(recordId).status).toBe('approved');
    renderPage();

    expect(await screen.findByRole('button', { name: 'Print Certificate' })).toBeTruthy();
    expect(screen.queryByTestId('voided-no-print')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Preview Certificate (Draft)' })).toBeNull();
  });
});
