/** @vitest-environment jsdom */
/**
 * Phase 84 — Job > Items tab readable on a phone.
 *
 * jsdom does no layout, so these tests only guard the Tailwind classes that
 * make the heading / item title take its own line below the `sm` breakpoint:
 *   - the "Item Details" header row wraps (`flex-wrap`, not `flex-row`);
 *   - each item's title button has `flex-1 basis-full sm:basis-0`.
 * What a phone actually shows is checked by the owner (see PHASE_84_RESULT).
 *
 * Mocks and the `savedJob` fixture are copied from
 * JobModal.phase50h3.test.tsx (lines 9-133); mocks unchanged, fixture has three
 * the item's remaining empty text fields (see the note at `savedJob`).
 */

import { describe, it, expect, afterEach, vi, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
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
  // Only difference from the 50H3 fixture: the item carries every Equipment text field (as
  // empty strings, same shape as ItemSearchPopup.test.tsx `eq()`). The Items tab card view
  // calls .trim() on them and crashes when undefined; the 50H3 tests never open that tab.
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
      resolution: '',
      calibrationMethods: '',
      accessories: '',
      machineLocation: '',
      remark: '',
      calibrationDate: '',
      certificateNumber: '',
    },
  ],
};

function openItemsTab() {
  render(<JobModal job={savedJob as Job} customers={[]} onClose={() => {}} onSuccess={() => {}} />);
  fireEvent.click(screen.getByRole('tab', { name: /^Items/ }));
}

/** The element that has the "Item Details" h3 as a direct child. */
function headerRow(): HTMLElement {
  const h3 = screen.getByText('Item Details', { exact: false, selector: 'span' }).closest('h3')!;
  return h3.parentElement as HTMLElement;
}

describe('JobModal — Items tab on a phone (Phase 84)', () => {
  it('a. the "Item Details" header row wraps (flex-wrap, not flex-row)', () => {
    openItemsTab();

    const row = headerRow();
    expect(row.classList.contains('flex-wrap')).toBe(true);
    expect(row.classList.contains('flex-row')).toBe(false);
  });

  it('b. the item title button is flex-1 basis-full sm:basis-0', () => {
    openItemsTab();

    const titleButton = screen
      .getAllByRole('button')
      .find((b) => b.hasAttribute('aria-expanded') && (b.textContent ?? '').includes('Item 1'))!;
    expect(titleButton).toBeTruthy();
    expect(titleButton.classList.contains('flex-1')).toBe(true);
    expect(titleButton.classList.contains('basis-full')).toBe(true);
    expect(titleButton.classList.contains('sm:basis-0')).toBe(true);
  });

  it('c. in Table view the header row still wraps', () => {
    openItemsTab();

    fireEvent.click(screen.getByRole('button', { name: 'Table' }));

    const row = headerRow();
    expect(row.classList.contains('flex-wrap')).toBe(true);
    expect(row.classList.contains('flex-row')).toBe(false);
  });
});
