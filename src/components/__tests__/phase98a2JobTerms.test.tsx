/** @vitest-environment jsdom */
/**
 * Phase 98A2 — Job Work Authorization terms without "SCS".
 *  E3 the Confidentiality and Subcontracting lines name the lab from Company
 *     Info (trimmed), or "The laboratory" when the name is empty or absent.
 *  T1 an existing job's non-empty stored statement is shown and saved
 *     unchanged; a new job (or an empty stored statement) gets the current terms.
 *  JobModal renders without a CompanyInfoProvider (it must not call useCompanyInfo).
 *
 * JobModal mocks copied from JobModal.phase94.test.tsx, unchanged (that test is
 * not edited). Added: a companyInfoService mock, so the real
 * CompanyInfoProvider can supply a company name.
 */

import { describe, it, expect, afterEach, vi, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, act } from '@testing-library/react';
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

vi.mock('../../services/jobNumberService', () => ({
  allocateJobNumber: vi.fn(async () => 'JOB-999'),
  jobNumberErrorMessage: vi.fn(() => 'job number error'),
}));

// Added for Phase 98A2: the real CompanyInfoProvider reads the name from here.
vi.mock('../../services/companyInfoService', () => ({
  getCompanyInfo: vi.fn(async () => ({ id: 'main', companyName: 'Acme Calibration' })),
}));

import { JobModal, buildWorkAuthTerms, workAuthStatementFor } from '../JobModal';
import { CompanyInfoProvider } from '../../contexts/CompanyInfoContext';
import { runTransaction, deleteField, serverTimestamp } from '../../services/firebase';

/** The constant JobModal held before Phase 98A2, copied verbatim as the fixture. */
const OLD_SCS_TERMS = [
  'Traceability: All calibration results are traceable to SI units via NIMT or equivalent NMI. Calibration certificates will reference the traceability chain.',
  'Confidentiality: SCS treats all customer data and technical information as strictly confidential and will not disclose it to third parties without prior written consent.',
  'Subcontracting: SCS does not normally subcontract calibration work. If subcontracting is required, prior written customer approval will be obtained.',
  'No Urgent Service: Express or urgent service is not available. Standard turnaround time will be confirmed at contract review. This policy is in line with current operational capacity.',
].join('\n\n');

/** The old text with only the two "SCS" lab names replaced. */
const oldWithName = (name: string) =>
  OLD_SCS_TERMS
    .replace('Confidentiality: SCS treats', `Confidentiality: ${name} treats`)
    .replace('Subcontracting: SCS does not', `Subcontracting: ${name} does not`);

describe('buildWorkAuthTerms (Phase 98A2, E3)', () => {
  it('names the company in the Confidentiality and Subcontracting lines; no "SCS" anywhere', () => {
    const text = buildWorkAuthTerms('Acme Calibration');
    expect(text).toContain('Confidentiality: Acme Calibration treats');
    expect(text).toContain('Subcontracting: Acme Calibration does not');
    expect(text).not.toContain('SCS');
  });

  it.each([[''], ['   '], [undefined], [null]])('uses "The laboratory" for %j', (name) => {
    const text = buildWorkAuthTerms(name);
    expect(text).toContain('Confidentiality: The laboratory treats');
    expect(text).toContain('Subcontracting: The laboratory does not');
    expect(text).toBe(oldWithName('The laboratory'));
  });

  it('trims the name', () => {
    expect(buildWorkAuthTerms('  Acme  ')).toBe(oldWithName('Acme'));
  });

  it('equals the old constant with only the two "SCS" replaced (NIMT, No Urgent lines and separators unchanged)', () => {
    expect(buildWorkAuthTerms('Acme Calibration')).toBe(oldWithName('Acme Calibration'));
    expect(buildWorkAuthTerms('SCS')).toBe(OLD_SCS_TERMS);
  });
});

describe('workAuthStatementFor (Phase 98A2, T1)', () => {
  it.each([['Acme Calibration'], [''], [undefined]])(
    'returns a non-empty stored statement unchanged (company name %j)',
    (name) => {
      expect(workAuthStatementFor(OLD_SCS_TERMS, name)).toBe(OLD_SCS_TERMS);
      expect(workAuthStatementFor('  Custom terms  ', name)).toBe('  Custom terms  ');
    }
  );

  it.each([[''], ['   \n '], [undefined], [null]])('stored %j gives the current terms', (stored) => {
    expect(workAuthStatementFor(stored, 'Acme Calibration')).toBe(buildWorkAuthTerms('Acme Calibration'));
    expect(workAuthStatementFor(stored, undefined)).toBe(buildWorkAuthTerms(undefined));
  });
});

const txUpdate = vi.fn();

afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  mockUseAuth.mockReturnValue({
    currentUser: { uid: 'u1', role: 'Admin' },
    isAdmin: true,
    loading: false,
  });
  vi.mocked(deleteField).mockImplementation((() => 'DELETE_FIELD') as any);
  vi.mocked(serverTimestamp).mockImplementation((() => 'SERVER_TIMESTAMP') as any);
  vi.mocked(runTransaction).mockImplementation((async (_db: unknown, fn: (tx: unknown) => Promise<unknown>) =>
    fn({
      get: async () => ({ exists: () => true, data: () => ({}) }),
      update: (...args: unknown[]) => txUpdate(...args),
    })) as any);
});

const existingJob = (statement: string): Job =>
  ({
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
    workAuthorization: {
      workAuthorizationStatement: statement,
      itemsConditionOnReceipt: 'Acceptable',
      laboratoryCapabilityAssessment: 'Full capability',
    },
  }) as Job;

const openWorkAuthTab = () => fireEvent.click(screen.getByRole('tab', { name: /Work auth/ }));

describe('JobModal terms (Phase 98A2)', () => {
  it('existing job with the old SCS text: shows the stored text and Save writes it back unchanged', async () => {
    render(
      <CompanyInfoProvider>
        <JobModal job={existingJob(OLD_SCS_TERMS)} customers={[]} onClose={() => {}} onSuccess={() => {}} />
      </CompanyInfoProvider>
    );
    // The company name has arrived (the provider's read resolved).
    const { getCompanyInfo } = await import('../../services/companyInfoService');
    await waitFor(() => expect(getCompanyInfo).toHaveBeenCalled());
    await act(async () => {
      await vi.mocked(getCompanyInfo).mock.results[0].value;
    });

    openWorkAuthTab();
    expect(screen.getByText(/^Confidentiality: SCS treats/)).toBeTruthy();
    expect(screen.getByText(/^Subcontracting: SCS does not/)).toBeTruthy();
    expect(screen.queryByText(/Acme Calibration/)).toBeNull();

    fireEvent.click(screen.getByTitle('Update Job'));
    await waitFor(() => expect(txUpdate).toHaveBeenCalledTimes(1));
    const written = txUpdate.mock.calls[0][1] as { workAuthorization: { workAuthorizationStatement: string } };
    expect(written.workAuthorization.workAuthorizationStatement).toBe(OLD_SCS_TERMS);
  });

  it('new job inside a provider shows the Company Info name', async () => {
    render(
      <CompanyInfoProvider>
        <JobModal job={null} customers={[]} onClose={() => {}} onSuccess={() => {}} />
      </CompanyInfoProvider>
    );
    openWorkAuthTab();
    expect(await screen.findByText(/^Confidentiality: Acme Calibration treats/)).toBeTruthy();
    expect(screen.getByText(/^Subcontracting: Acme Calibration does not/)).toBeTruthy();
  });

  it('no CompanyInfoProvider at all: JobModal renders and a new job shows "The laboratory"', () => {
    render(<JobModal job={null} customers={[]} onClose={() => {}} onSuccess={() => {}} />);
    openWorkAuthTab();
    expect(screen.getByText(/^Confidentiality: The laboratory treats/)).toBeTruthy();
    expect(screen.getByText(/^Subcontracting: The laboratory does not/)).toBeTruthy();
    expect(screen.queryByText(/SCS/)).toBeNull();
  });
});
