/** @vitest-environment jsdom */
/**
 * Phase 94 — the job's Completed Date in JobModal.
 *  R1 status set TO Completed → today (Asia/Bangkok); admin may edit; non-admin read-only.
 *  R2 status set AWAY from Completed → cleared (removed from the document on Save).
 *  R3 an old Completed job without a date is not stamped by opening or saving it.
 *  R4 not in the future; not before the Received Date.
 *
 * Mocks copied from JobModal.phase50h3.test.tsx, unchanged. Added: a
 * jobNumberService mock (a new job's Save asks it for a number), and, per test,
 * implementations for the firebase mock's runTransaction / deleteField /
 * serverTimestamp so the written object can be read.
 *
 * "Now" is 2026-12-07T18:30:00Z: still the 7th in UTC, already 2026-12-08 in Bangkok.
 */

import { describe, it, expect, afterEach, vi, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react';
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

// Added for Phase 94: a new job's Save asks the server for its number.
vi.mock('../../services/jobNumberService', () => ({
  allocateJobNumber: vi.fn(async () => 'SCS-CAL-26999'),
  jobNumberErrorMessage: vi.fn(() => 'job number error'),
}));

import { JobModal } from '../JobModal';
import { runTransaction, setDoc, deleteField, serverTimestamp } from '../../services/firebase';

const txUpdate = vi.fn();
const NOW = new Date('2026-12-07T18:30:00Z');
const LAB_TODAY = '2026-12-08';
const DELETE = 'DELETE_FIELD';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  mockUseAuth.mockReturnValue({
    currentUser: { uid: 'u1', role: 'Admin' },
    isAdmin: true,
    loading: false,
  });
  vi.mocked(deleteField).mockImplementation((() => DELETE) as any);
  vi.mocked(serverTimestamp).mockImplementation((() => 'SERVER_TIMESTAMP') as any);
  vi.mocked(runTransaction).mockImplementation((async (_db: unknown, fn: (tx: unknown) => Promise<unknown>) =>
    fn({
      get: async () => ({ exists: () => true, data: () => ({}) }),
      update: (...args: unknown[]) => txUpdate(...args),
    })) as any);
});

const baseJob = (over: Partial<Job> = {}): Job =>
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
    ...over,
  }) as Job;

const renderJob = (job: Job | null) =>
  render(<JobModal job={job} customers={[]} onClose={() => {}} onSuccess={() => {}} />);

const setStatus = (status: string) => {
  fireEvent.click(screen.getByTitle('Change Status (Admin only)'));
  fireEvent.click(screen.getByRole('button', { name: status }));
};

const row = () => screen.queryByTestId('completed-date');
const dateInput = () => within(screen.getByTestId('completed-date')).getByLabelText('Completed Date') as HTMLInputElement;

const save = async (title = 'Update Job') => {
  fireEvent.click(screen.getByTitle(title));
};

const written = async (): Promise<Record<string, unknown>> => {
  await waitFor(() => expect(txUpdate).toHaveBeenCalledTimes(1));
  return txUpdate.mock.calls[0][1] as Record<string, unknown>;
};

describe('JobModal — Completed Date (Phase 94)', () => {
  it('R1: admin sets Completed → row shows today on the lab calendar, with today as max', () => {
    renderJob(baseJob());
    expect(row()).toBeNull();
    setStatus('Completed');
    expect(row()).toBeTruthy();
    expect(within(row()!).getByText('Completed Date', { selector: 'label' })).toBeTruthy();
    expect(
      within(row()!).getByText('Date the job was completed. Filled with today when the status is set to Completed.')
    ).toBeTruthy();
    expect(dateInput().value).toBe(LAB_TODAY);
    expect(dateInput().max).toBe(LAB_TODAY);
  });

  it('R1: Save writes the date', async () => {
    renderJob(baseJob());
    setStatus('Completed');
    await save();
    expect((await written()).completedDate).toBe(LAB_TODAY);
  });

  it('R1: the admin may edit the date before saving', async () => {
    renderJob(baseJob());
    setStatus('Completed');
    fireEvent.change(dateInput(), { target: { value: '2026-12-01' } });
    await save();
    expect((await written()).completedDate).toBe('2026-12-01');
  });

  it('R2: In Progress → row hidden and the value cleared (Completed again shows today, not the edit)', () => {
    renderJob(baseJob());
    setStatus('Completed');
    fireEvent.change(dateInput(), { target: { value: '2026-12-01' } });
    setStatus('In Progress');
    expect(row()).toBeNull();
    setStatus('Completed');
    expect(dateInput().value).toBe(LAB_TODAY);
  });

  it('R2: leaving Completed removes a stored date on Save (deleteField)', async () => {
    renderJob(baseJob({ status: 'Completed', completedDate: '2026-12-01' }));
    expect(dateInput().value).toBe('2026-12-01');
    setStatus('Halt');
    await save();
    expect((await written()).completedDate).toBe(DELETE);
  });

  it('R2: a job that never had a date gets no key when it is not Completed', async () => {
    renderJob(baseJob({ status: 'In Progress' }));
    await save();
    expect('completedDate' in (await written())).toBe(false);
  });

  it('R3: old Completed job with no date → empty input, not today; Save writes no key', async () => {
    renderJob(baseJob({ status: 'Completed' }));
    expect(row()).toBeTruthy();
    expect(dateInput().value).toBe('');
    await save();
    expect('completedDate' in (await written())).toBe(false);
  });

  it('R3: Completed job with a stored date → Save keeps it', async () => {
    renderJob(baseJob({ status: 'Completed', completedDate: '2026-11-20' }));
    await save();
    expect((await written()).completedDate).toBe('2026-11-20');
  });

  it('non-admin: no input; "Not recorded" when empty', () => {
    mockUseAuth.mockReturnValue({ currentUser: { uid: 'u2', role: 'Staff' }, isAdmin: false, loading: false });
    renderJob(baseJob({ status: 'Completed' }));
    expect(within(row()!).queryByRole('textbox')).toBeNull();
    expect(row()!.querySelector('input')).toBeNull();
    expect(within(row()!).getByText('Not recorded')).toBeTruthy();
  });

  it('non-admin: the date as dd/mm/yyyy', () => {
    mockUseAuth.mockReturnValue({ currentUser: { uid: 'u2', role: 'Staff' }, isAdmin: false, loading: false });
    renderJob(baseJob({ status: 'Completed', completedDate: '2026-12-01' }));
    expect(row()!.querySelector('input')).toBeNull();
    expect(within(row()!).getByText('01/12/2026')).toBeTruthy();
  });

  it('R4: a future date — the Save button is stopped by the input\'s own max check; nothing written', async () => {
    renderJob(baseJob({ status: 'Completed' }));
    fireEvent.change(dateInput(), { target: { value: '2026-12-09' } });
    expect(dateInput().validity.rangeOverflow).toBe(true);
    await save();
    // Give a submit, had there been one, time to reach the transaction.
    await new Promise((r) => setTimeout(r, 50));
    expect(runTransaction).not.toHaveBeenCalled();
    expect(txUpdate).not.toHaveBeenCalled();
  });

  it('R4: a future date that reaches handleSubmit (max check bypassed) is refused with the exact message', async () => {
    const { container } = renderJob(baseJob({ status: 'Completed' }));
    fireEvent.change(dateInput(), { target: { value: '2026-12-09' } });
    fireEvent.submit(container.ownerDocument.getElementById('job-form')!);
    expect(await screen.findByText('Completed Date cannot be in the future.')).toBeTruthy();
    expect(runTransaction).not.toHaveBeenCalled();
    expect(txUpdate).not.toHaveBeenCalled();
  });

  it('R4: a date before the Received Date blocks Save with the exact message', async () => {
    renderJob(baseJob({ status: 'Completed', startDate: '2026-09-11' }));
    fireEvent.change(dateInput(), { target: { value: '2026-09-10' } });
    await save();
    expect(await screen.findByText('Completed Date cannot be before the Received Date.')).toBeTruthy();
    expect(runTransaction).not.toHaveBeenCalled();
  });

  it('R4: equal to the Received Date saves', async () => {
    renderJob(baseJob({ status: 'Completed', startDate: '2026-09-11' }));
    fireEvent.change(dateInput(), { target: { value: '2026-09-11' } });
    await save();
    expect((await written()).completedDate).toBe('2026-09-11');
  });

  describe('new job (setDoc)', () => {
    const fillNewJob = () => {
      // Job tab: Title is the input after the "Title" label.
      const titleLabel = screen.getAllByText(/^Title/, { selector: 'label' })[0];
      const titleInput = titleLabel.closest('div')!.parentElement!.querySelector('input') as HTMLInputElement;
      fireEvent.change(titleInput, { target: { value: 'New job' } });
      fireEvent.click(screen.getByRole('tab', { name: /Customer/ }));
      fireEvent.change(screen.getByPlaceholderText('e.g. Acme Calibration Ltd'), { target: { value: 'Acme' } });
      fireEvent.change(screen.getByPlaceholderText('Enter contact person name'), { target: { value: 'Somchai' } });
      fireEvent.click(screen.getByRole('tab', { name: /Items/ }));
      fireEvent.change(screen.getAllByPlaceholderText('Item or equipment name')[0], { target: { value: 'UTM' } });
      fireEvent.click(screen.getByRole('tab', { name: /Job/ }));
    };

    const setDocData = async (): Promise<Record<string, unknown>> => {
      await waitFor(() => expect(setDoc).toHaveBeenCalledTimes(1));
      return vi.mocked(setDoc).mock.calls[0][1] as Record<string, unknown>;
    };

    it('Completed → completedDate written; deleteField never used', async () => {
      renderJob(null);
      fillNewJob();
      setStatus('Completed');
      await save('Create Job');
      const data = await setDocData();
      expect(data.completedDate).toBe(LAB_TODAY);
      expect(deleteField).not.toHaveBeenCalled();
    });

    it('not Completed → no completedDate key', async () => {
      renderJob(null);
      fillNewJob();
      await save('Create Job');
      const data = await setDocData();
      expect('completedDate' in data).toBe(false);
      expect(deleteField).not.toHaveBeenCalled();
    });
  });
});
