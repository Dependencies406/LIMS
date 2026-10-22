/** @vitest-environment jsdom */
/**
 * Phase 49C added the Record button on the Job item card; Phase 56 opened it
 * to every signed-in user.
 *
 * Admin and non-admin both see it, and it opens /jobs/<jobId>/items/<itemId>/record.
 * The App route guard has no render test (App has no render test), so the
 * owner's browser check covers it.
 *
 * Mocks follow JobModal.phase48c.test.tsx, with a shared navigate spy.
 */

import { describe, it, expect, afterEach, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';

const mockUseAuth = vi.fn();
const mockNavigate = vi.fn();

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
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
vi.mock('../TemplateBasedPdfPreviewModal', () => ({ TemplateBasedPdfPreviewModal: () => null }));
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

const RECORD_TITLE = 'Open calibration recording sheet for this item';

afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
});

function setRole(isAdmin: boolean) {
  mockUseAuth.mockReturnValue({
    currentUser: { uid: 'u1', role: isAdmin ? 'Admin' : 'Technician' },
    isAdmin,
    loading: false,
  });
}

function makeEquipment(id: string, name: string) {
  return {
    id,
    name,
    manufacturer: '',
    model: '',
    serialNumber: '',
    assetTag: '',
    calibrationPoint: '',
    unit: '',
    calibrationMethods: '',
    accessories: '',
    machineLocation: '',
    calibrationDate: '',
    remark: '',
    certificateNumber: '',
  };
}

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
  equipment: [makeEquipment('eq-1', 'Gauge'), makeEquipment('eq-2', 'Universal Testing Machine')],
};

/** Renders the modal and opens the Items tab, where the item cards are. */
function renderJobOnItemsTab(job: any, expectedCards: number) {
  render(<JobModal job={job} customers={[]} onClose={() => {}} onSuccess={() => {}} />);
  fireEvent.click(screen.getByRole('tab', { name: /Items/ }));
  // Guard against a vacuous "no button": the cards must be on screen.
  expect(screen.getAllByTitle('Duplicate this item (without certificate number)')).toHaveLength(
    expectedCards
  );
}

describe('JobModal — Record button on the item card (Phase 49C, every signed-in user since Phase 56)', () => {
  it('admin sees one Record button per saved item', () => {
    setRole(true);
    renderJobOnItemsTab(savedJob, 2);

    expect(screen.getAllByTitle(RECORD_TITLE)).toHaveLength(2);
  });

  it('non-admin sees one Record button per saved item', () => {
    setRole(false);
    renderJobOnItemsTab(savedJob, 2);

    expect(screen.getAllByTitle(RECORD_TITLE)).toHaveLength(2);
  });

  it('the button opens /jobs/<jobId>/items/<itemId>/record for its own item', () => {
    setRole(true);
    renderJobOnItemsTab(savedJob, 2);

    fireEvent.click(screen.getAllByTitle(RECORD_TITLE)[1]);

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith('/jobs/job-1/items/eq-2/record');
  });

  it('admin creating a new job (no saved id yet) sees no Record button', () => {
    setRole(true);
    renderJobOnItemsTab(null, 1);

    expect(screen.queryByTitle(RECORD_TITLE)).toBeNull();
  });
});
