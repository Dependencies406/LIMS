/** @vitest-environment jsdom */
/**
 * Phase 48C — the Job PDF prints the SAVED job (owner decision D1).
 *
 * - hasUnsavedJobFormChanges: the pure comparison behind the PDF button.
 * - JobModal: a saved job opened and not edited opens the preview; after an
 *   edit the user is told to save first and the preview stays closed. The
 *   preview receives the saved job, not the form.
 *
 * Mocks follow JobModalCertificateNumberGenerateControl.test.tsx.
 */

import { describe, it, expect, afterEach, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import type { Job } from '../../types';

const mockUseAuth = vi.fn();

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
}));

vi.mock('../../services/firebase', () => ({
  db: {},
  doc: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  getDoc: vi.fn(async () => ({ exists: () => false, data: () => ({}) })),
  serverTimestamp: vi.fn(),
  deleteField: vi.fn(),
  runTransaction: vi.fn(),
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

// Stable references across renders (see the note in the certificate-number test).
const STABLE_USERS = { users: [] as unknown[], loading: false, error: null };
vi.mock('../../hooks/useUsers', () => ({
  useUsers: () => STABLE_USERS,
}));

const STABLE_PERMISSION = { hasPermission: true, loading: false };
vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => STABLE_PERMISSION,
}));

vi.mock('../../services/jobIdService', () => ({
  getNextJobId: vi.fn(async () => 'JOB-001'),
  incrementJobIdSequence: vi.fn(),
}));

vi.mock('../../services/certificateNumberConfigService', () => ({
  certificateNumberConfigService: {
    subscribeToEquipmentNames: vi.fn(() => () => {}),
    getConfigByEquipmentName: vi.fn(async () => null),
  },
}));

vi.mock('../../services/certificateNumberGeneratorService', () => ({
  generateCertificateNumberForEquipment: vi.fn(),
}));

vi.mock('../../services/manufacturerListService', () => ({
  getManufacturerNames: vi.fn(async () => []),
}));

vi.mock('../../services/modelListService', () => ({
  getModelNames: vi.fn(async () => []),
}));

vi.mock('../../services/calibrationMethodListService', () => ({
  getCalibrationMethodNames: vi.fn(async () => []),
}));

vi.mock('../../services/userService', () => ({
  matchUserFromAssignedStaffValue: vi.fn(() => null),
}));

vi.mock('../../services/jobService', () => ({
  jobService: { deleteJob: vi.fn() },
}));

vi.mock('../../services/customerService', () => ({
  customerService: { createCustomer: vi.fn() },
}));

vi.mock('../../services/customerIdService', () => ({
  getNextCustomerId: vi.fn(async () => 'CUST-001'),
  incrementCustomerIdSequence: vi.fn(),
}));

vi.mock('../SignatureCanvas', () => ({ SignatureCanvas: () => null }));
vi.mock('../EquipmentFileUpload', () => ({ EquipmentFileUpload: () => null }));
// The preview shows which job it was given, so the test can tell saved from form.
vi.mock('../TemplateBasedPdfPreviewModal', () => ({
  TemplateBasedPdfPreviewModal: ({ isOpen, job }: { isOpen: boolean; job: Job }) =>
    isOpen ? <div data-testid="pdf-preview">{`preview:${job.title}`}</div> : null,
}));
vi.mock('../StatementOfConformityPdfUpload', () => ({ StatementOfConformityPdfUpload: () => null }));
vi.mock('../JobAttachmentsPanel', () => ({ JobAttachmentsPanel: () => null }));
vi.mock('../common', () => ({
  IconButton: (props: any) => <button type="button" {...props} />,
  PlusIcon: () => null,
  DuplicateIcon: () => null,
  ExcelIcon: () => null,
  CheckIcon: () => null,
}));

import { JobModal, hasUnsavedJobFormChanges } from '../JobModal';

afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  mockUseAuth.mockReturnValue({
    currentUser: { uid: 'u1', role: 'Admin' },
    isAdmin: true,
    loading: false,
  });
});

const SAVE_FIRST = 'Save the job first. The PDF shows the saved job only.';

function formJob(overrides: Partial<Job> = {}): Job {
  return {
    id: 'job-1',
    jobId: 'JOB-001',
    title: 'Test job',
    status: 'In Progress',
    customerCode: 'C1',
    customerName: 'Acme',
    customerContact: 'Somchai',
    equipment: [{ id: 'eq-1', name: 'Gauge', serialNumber: 'SN-1' } as any],
    serviceInformation: { serviceRequested: 'Calibration', statementOfConformity: 'Not required' },
    createdAt: new Date('2026-10-01T08:00:00Z'),
    updatedAt: new Date('2026-10-06T08:00:00Z'),
    createdBy: 'u1',
    ...overrides,
  } as Job;
}

describe('hasUnsavedJobFormChanges', () => {
  it('the same form → false', () => {
    expect(hasUnsavedJobFormChanges(formJob(), formJob())).toBe(false);
  });

  it('one field changed → true', () => {
    expect(hasUnsavedJobFormChanges(formJob(), formJob({ title: 'Changed' }))).toBe(true);
  });

  it('a changed item field → true', () => {
    const edited = formJob({ equipment: [{ id: 'eq-1', name: 'Gauge', serialNumber: 'SN-2' } as any] });
    expect(hasUnsavedJobFormChanges(formJob(), edited)).toBe(true);
  });

  it('only createdAt / updatedAt different → false', () => {
    const later = formJob({
      createdAt: new Date('2020-01-01T00:00:00Z'),
      updatedAt: new Date('2030-01-01T00:00:00Z'),
    });
    expect(hasUnsavedJobFormChanges(formJob(), later)).toBe(false);
  });

  it('key order and undefined-valued keys do not count as changes', () => {
    const a = { ...formJob(), poNumber: undefined } as Job;
    const { title, ...rest } = formJob();
    const b = { title, ...rest } as Job;
    expect(hasUnsavedJobFormChanges(a, b)).toBe(false);
  });
});

/** A saved job, as currentJob holds it. */
const savedJob: any = {
  id: 'job-1',
  jobId: 'JOB-001',
  title: 'Test job',
  status: 'In Progress',
  customerCode: 'C1',
  customerName: 'Acme',
  customerContact: 'Somchai',
  receivedDate: '2026-10-01',
  createdAt: new Date('2026-10-01T08:00:00Z'),
  updatedAt: new Date('2026-10-06T08:00:00Z'),
  createdBy: 'u1',
  equipment: [
    {
      id: 'eq-1',
      name: 'Universal Testing Machine',
      manufacturer: '',
      model: '',
      serialNumber: 'SN-1',
      assetTag: '',
      calibrationPoint: '',
      unit: '',
      calibrationMethods: '',
      accessories: '',
      machineLocation: '',
      calibrationDate: '',
      remark: '',
      certificateNumber: '',
    },
  ],
};

function renderJob(job: any = savedJob) {
  return render(<JobModal job={job} customers={[]} onClose={() => {}} onSuccess={() => {}} />);
}

function clickPdfButton() {
  fireEvent.click(screen.getByTitle('Template PDF preview'));
}

describe('JobModal — the PDF button prints the saved job (Phase 48C, D1)', () => {
  it('a saved job opened and not edited → the PDF button opens the preview', () => {
    renderJob();

    clickPdfButton();

    expect(screen.getByTestId('pdf-preview')).toBeTruthy();
    expect(screen.queryByText(SAVE_FIRST)).toBeNull();
  });

  it('after editing the title → "Save the job first" and the preview stays closed', () => {
    renderJob();

    fireEvent.change(screen.getByDisplayValue('Test job'), { target: { value: 'Edited title' } });
    clickPdfButton();

    expect(screen.getByText(SAVE_FIRST)).toBeTruthy();
    expect(screen.queryByTestId('pdf-preview')).toBeNull();
  });

  it('editing back to the saved value → the preview opens again', () => {
    renderJob();
    const title = screen.getByDisplayValue('Test job');

    fireEvent.change(title, { target: { value: 'Edited title' } });
    fireEvent.change(title, { target: { value: 'Test job' } });
    clickPdfButton();

    expect(screen.getByTestId('pdf-preview')).toBeTruthy();
  });

  it('the preview is given the saved job, not the form', () => {
    renderJob();

    clickPdfButton();

    expect(screen.getByTestId('pdf-preview').textContent).toBe('preview:Test job');
  });

  it('an effect that changes the form after the fill (customer signer name) is not an edit', () => {
    // The stored signer name differs from the contact; the contact effect
    // rewrites it right after the fill. The snapshot must come after that.
    renderJob({
      ...savedJob,
      workAuthorization: {
        workAuthorizationStatement: '',
        itemsConditionOnReceipt: 'Acceptable',
        laboratoryCapabilityAssessment: 'Full capability',
        customerSignature: { signatureData: 'data:x', signerName: 'Old name', signedDate: '2026-10-01' },
      },
    });

    clickPdfButton();

    expect(screen.queryByText(SAVE_FIRST)).toBeNull();
    expect(screen.getByTestId('pdf-preview')).toBeTruthy();
  });
});
