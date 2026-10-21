/** @vitest-environment jsdom */
/**
 * phase50eSignOffPosition.test.tsx
 *
 * Phase 50E Task 2, on the REAL record page with the real services over the
 * fake Firestore. A new file on purpose: existing screen tests are not
 * rewritten for this phase (only phase50d2CertificateTextScreens.test.tsx's
 * mocked user gained a Position, per the owner ruling of 2026-10-16).
 *
 *   - a signer whose Position is blank in User Management cannot Review or
 *     Approve: the button is disabled and says why, in the same place the
 *     permission reason appears;
 *   - with a Position filled in, both buttons work again;
 *   - signing freezes that Position onto the signature — reviewerSignature
 *     and approverSignature both carry signerPosition as stored at the moment
 *     of signing, so a later edit to the user cannot change an issued
 *     certificate.
 *
 * The stand-ins are the ones phase50d2CertificateTextScreens.test.tsx uses
 * (fake Firestore, auth, permissions, the PDF button, RecordingGrid), plus
 * SignatureCanvas, which needs a real canvas 2D context jsdom does not have.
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

/** The signed-in user, swapped per test (position blank or filled). */
const signedIn = vi.hoisted(() => ({
  user: { uid: 'reviewer1', displayName: 'Rita Reviewer', email: 'rita@lab.test' } as Record<string, unknown>,
}));
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: signedIn.user, isAdmin: false }),
}));

const permissions = vi.hoisted(() => ({ granted: true }));
vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: permissions.granted, loading: false }),
}));

vi.mock('../../components/TemplateBasedRecordPdfGenerator', () => ({
  TemplateBasedRecordPdfGenerator: () => null,
}));

// Draws a signature without a canvas, exactly as RecordSignOffModal.test.tsx does.
vi.mock('../../components/SignatureCanvas', () => ({
  SignatureCanvas: ({ onChange, signerName }: any) => (
    <button
      type="button"
      onClick={() => onChange({ signatureData: 'data:image/png;base64,x', signerName, signedDate: new Date(2026, 9, 16) })}
    >
      Simulate draw
    </button>
  ),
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

const POSITION_REASON = 'Your Position is blank in User Management. Ask an admin to fill it in, then sign.';

beforeEach(() => {
  store().clear();
  window.localStorage.clear();
  vi.clearAllMocks();
  permissions.granted = true;
  signedIn.user = { uid: 'reviewer1', displayName: 'Rita Reviewer', email: 'rita@lab.test' };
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

/** A record committed by tech1; `reviewed` also reviews it as someone else. */
async function committedRecord(options: { reviewed?: boolean } = {}): Promise<string> {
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
  if (options.reviewed) {
    await calibrationRecordService.reviewRecord(
      recordId,
      { signatureData: 's', signerName: 'Someone Else', signedDate: new Date(2026, 9, 15), signerPosition: 'Metrologist' },
      'reviewer0',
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

// ── The gate ────────────────────────────────────────────────────────────────

describe('a blank Position stops signing', () => {
  it('Review is disabled, with the sentence under it and in its tooltip', async () => {
    await committedRecord();
    renderPage();
    const review = (await screen.findByText('Review')) as HTMLButtonElement;
    expect(review.disabled).toBe(true);
    expect(review.getAttribute('title')).toBe(POSITION_REASON);
    expect(screen.getByTestId('review-position-reason').textContent).toBe(POSITION_REASON);
  });

  it('a Position of only spaces counts as blank', async () => {
    signedIn.user = { uid: 'reviewer1', displayName: 'Rita Reviewer', email: 'rita@lab.test', position: '   ' };
    await committedRecord();
    renderPage();
    const review = (await screen.findByText('Review')) as HTMLButtonElement;
    expect(review.disabled).toBe(true);
    expect(screen.getByTestId('review-position-reason').textContent).toBe(POSITION_REASON);
  });

  it('Approve is disabled too, after the permission reason', async () => {
    permissions.granted = false;
    await committedRecord({ reviewed: true });
    renderPage();
    const approve = (await screen.findByText('Approve')) as HTMLButtonElement;
    expect(approve.disabled).toBe(true);
    expect(approve.getAttribute('title')).toBe(`You don't have permission to approve records.\n${POSITION_REASON}`);
    expect(screen.getByTestId('approve-position-reason').textContent).toBe(POSITION_REASON);
  });

  it('with a Position filled in, Review is offered and says nothing about Position', async () => {
    signedIn.user = { uid: 'reviewer1', displayName: 'Rita Reviewer', email: 'rita@lab.test', position: 'Senior Metrologist' };
    await committedRecord();
    renderPage();
    const review = (await screen.findByText('Review')) as HTMLButtonElement;
    expect(review.disabled).toBe(false);
    expect(review.getAttribute('title')).toBeNull();
    expect(screen.queryByTestId('review-position-reason')).toBeNull();
  });

  it('with a Position filled in, Approve is offered', async () => {
    signedIn.user = { uid: 'approver1', displayName: 'Alan Approver', email: 'alan@lab.test', position: 'Technical Manager' };
    await committedRecord({ reviewed: true });
    renderPage();
    const approve = (await screen.findByText('Approve')) as HTMLButtonElement;
    expect(approve.disabled).toBe(false);
    expect(screen.queryByTestId('approve-position-reason')).toBeNull();
  });
});

// ── Frozen at signing ───────────────────────────────────────────────────────

describe('the Position is frozen onto the signature', () => {
  it('Review writes signerPosition on reviewerSignature, with the name', async () => {
    signedIn.user = { uid: 'reviewer1', displayName: 'Rita Reviewer', email: 'rita@lab.test', position: 'Senior Metrologist' };
    const recordId = await committedRecord();
    renderPage();

    fireEvent.click(await screen.findByText('Review'));
    // The modal shows the Position it is about to freeze, read-only.
    expect((await screen.findByTestId('signer-position')).textContent).toBe('Senior Metrologist');
    fireEvent.click(screen.getByText('Simulate draw'));
    fireEvent.click(screen.getByText(/Confirm/));

    await waitFor(() => expect(storedRecord(recordId).status).toBe('reviewed'));
    expect(storedRecord(recordId).reviewerSignature).toMatchObject({
      signerName: 'Rita Reviewer',
      signerPosition: 'Senior Metrologist',
    });
  });

  it('Approve writes signerPosition on approverSignature, leaving the reviewer\'s own alone', async () => {
    signedIn.user = { uid: 'approver1', displayName: 'Alan Approver', email: 'alan@lab.test', position: 'Technical Manager' };
    const recordId = await committedRecord({ reviewed: true });
    renderPage();

    fireEvent.click(await screen.findByText('Approve'));
    expect((await screen.findByTestId('signer-position')).textContent).toBe('Technical Manager');
    fireEvent.click(screen.getByText('Simulate draw'));
    fireEvent.click(screen.getByText(/Confirm/));

    await waitFor(() => expect(storedRecord(recordId).status).toBe('approved'));
    expect(storedRecord(recordId).approverSignature).toMatchObject({
      signerName: 'Alan Approver',
      signerPosition: 'Technical Manager',
    });
    expect(storedRecord(recordId).reviewerSignature).toMatchObject({
      signerName: 'Someone Else',
      signerPosition: 'Metrologist',
    });
  });
});
