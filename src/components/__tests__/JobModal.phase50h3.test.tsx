/** @vitest-environment jsdom */
/**
 * Phase 50H3 — the Job form's Start Date is shown as "Received Date"
 * (owner decisions 2, 3). The stored key stays `startDate`.
 *
 * Mocks copied from JobModal.phase48c.test.tsx, unchanged.
 */

import { describe, it, expect, afterEach, vi, beforeEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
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

import { JobModal } from '../JobModal';

afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  mockUseAuth.mockReturnValue({
    currentUser: { uid: 'u1', role: 'Admin' },
    isAdmin: true,
    loading: false,
  });
});

const HINT = 'Item received at the lab, or arrival on site — printed on certificates';

const savedJob: any = {
  id: 'job-1',
  jobId: 'JOB-001',
  title: 'Test job',
  status: 'In Progress',
  customerCode: 'C1',
  customerName: 'Acme',
  customerContact: 'Somchai',
  startDate: '2026-09-11',
  createdAt: new Date('2026-10-01T08:00:00Z'),
  updatedAt: new Date('2026-10-06T08:00:00Z'),
  createdBy: 'u1',
  equipment: [{ id: 'eq-1', name: 'Universal Testing Machine', serialNumber: 'SN-1' }],
};

describe('JobModal — "Received Date" (Phase 50H3)', () => {
  it('shows the label "Received Date" with the new hint, and no "Start Date" label', () => {
    render(<JobModal job={savedJob as Job} customers={[]} onClose={() => {}} onSuccess={() => {}} />);

    expect(screen.getByText('Received Date', { selector: 'label' })).toBeTruthy();
    expect(screen.getByText(HINT)).toBeTruthy();
    expect(screen.queryByText('Start Date')).toBeNull();
    expect(screen.queryByText('When the job begins')).toBeNull();
  });

  it('the Received Date input holds the saved startDate', () => {
    render(<JobModal job={savedJob as Job} customers={[]} onClose={() => {}} onSuccess={() => {}} />);

    const row = screen.getByText('Received Date', { selector: 'label' }).closest('div')!.parentElement!;
    const input = row.querySelector('input[type="date"]') as HTMLInputElement;
    expect(input.value).toBe('2026-09-11');
  });
});
