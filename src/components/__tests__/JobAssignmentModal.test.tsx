/** @vitest-environment jsdom */
/**
 * Phase 46E — job assignment behind the "Assign jobs" permission.
 *
 * Two parts:
 *  1. JobAssignmentModal: who is notified, in which case, and that only the
 *     assignment itself can fail the action.
 *  2. JobModal's Assigned Staff row: display only, Assign / Reassign gated by
 *     `jobs.assign`, and — the point of the rules lock — a normal Save of an
 *     existing job never writes `assignedStaff` or `expectedFinishDate`.
 *
 * Services are mocked at the module edge, as in
 * JobModalCertificateNumberGenerateControl.test.tsx.
 */

import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';

const m = vi.hoisted(() => ({
  useAuth: vi.fn(),
  assignJob: vi.fn(),
  logJobAction: vi.fn(),
  logStaffAction: vi.fn(),
  notifyJobAssigned: vi.fn(),
  notifyJobUnassigned: vi.fn(),
  notifyJobMessage: vi.fn(),
  getAllUsers: vi.fn(),
  getDoc: vi.fn(),
  txUpdate: vi.fn(),
  txStoredJob: {} as Record<string, unknown>,
  // Hook results MUST be stable references across renders (see the JobModal
  // certificate test): tests flip `hasPermission` on these objects.
  perms: {
    assign: { hasPermission: true, loading: false },
    edit: { hasPermission: true, loading: false },
    other: { hasPermission: true, loading: false },
  },
  users: { users: [] as unknown[], loading: false, error: null },
}));

// ── Modal dependencies ──

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => m.useAuth(),
}));

vi.mock('../../services/jobService', () => ({
  jobService: {
    assignJob: (...args: unknown[]) => m.assignJob(...args),
    deleteJob: vi.fn(),
  },
}));

vi.mock('../../services/jobLoggingService', () => ({
  jobLoggingService: {
    logJobAction: (...args: unknown[]) => m.logJobAction(...args),
    logStaffAction: (...args: unknown[]) => m.logStaffAction(...args),
  },
}));

vi.mock('../../services/notificationService', () => ({
  notificationService: {
    notifyJobAssigned: (...args: unknown[]) => m.notifyJobAssigned(...args),
    notifyJobUnassigned: (...args: unknown[]) => m.notifyJobUnassigned(...args),
    notifyJobMessage: (...args: unknown[]) => m.notifyJobMessage(...args),
  },
}));

// The same matching order as the real one: uid, e-mail, "first last", display name.
vi.mock('../../services/userService', () => ({
  userService: { getAllUsers: () => m.getAllUsers() },
  matchUserFromAssignedStaffValue: (raw: string, users: any[]) => {
    const v = (raw || '').trim();
    if (!v) return undefined;
    const lower = v.toLowerCase();
    return (
      users.find((u) => u.uid === v) ??
      users.find((u) => (u.email || '').toLowerCase() === lower) ??
      users.find((u) => `${u.firstName} ${u.lastName}`.trim().toLowerCase() === lower) ??
      users.find((u) => (u.displayName ?? '').trim().toLowerCase() === lower)
    );
  },
}));

// ── JobModal's other dependencies ──

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
}));

vi.mock('../../services/firebase', () => ({
  db: {},
  doc: vi.fn(() => ({})),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  getDoc: (...args: unknown[]) => m.getDoc(...args),
  serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
  deleteField: vi.fn(() => 'DELETE_FIELD'),
  runTransaction: vi.fn(async (_db: unknown, fn: (tx: unknown) => Promise<unknown>) =>
    fn({
      get: async () => ({ exists: () => true, data: () => m.txStoredJob }),
      update: (...args: unknown[]) => m.txUpdate(...args),
    })
  ),
}));

vi.mock('../../hooks/useUsers', () => ({
  useUsers: () => m.users,
}));

vi.mock('../../hooks/usePermission', () => ({
  usePermission: (permission: string) =>
    permission === 'jobs.assign' ? m.perms.assign : permission === 'jobs.edit' ? m.perms.edit : m.perms.other,
}));

vi.mock('../../services/jobIdService', () => ({
  getNextJobId: vi.fn(async () => 'JOB-002'),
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

import { JobAssignmentModal } from '../JobAssignmentModal';
import { JobModal } from '../JobModal';

// ── Fixtures ──

const ME = { uid: 'u-me', email: 'mia@lab.test', firstName: 'Mia', lastName: 'Manager', role: 'admin', isActive: true };
const ANN = { uid: 'u-ann', email: 'ann@lab.test', firstName: 'Ann', lastName: 'Smith', role: 'staff', isActive: true };
const BOB = { uid: 'u-bob', email: 'bob@lab.test', firstName: 'Bob', lastName: 'Builder', role: 'staff', isActive: true };
const ALL_USERS = [ME, ANN, BOB];

const NOTIFIERS = () => [m.notifyJobAssigned, m.notifyJobUnassigned, m.notifyJobMessage];
const notificationCount = () => NOTIFIERS().reduce((n, fn) => n + fn.mock.calls.length, 0);

/** A saved job; `overrides` sets who holds it and when it is due. */
function savedJob(overrides: Record<string, unknown> = {}): any {
  return {
    id: 'job-1',
    jobId: 'JOB-001',
    title: 'Test job',
    status: 'In Progress',
    customerCode: 'C1',
    customerName: 'Acme',
    customerContact: 'Joe Bloggs',
    appointmentDate: '2026-10-10',
    assignedStaff: '',
    equipment: [
      {
        id: 'eq-1',
        name: 'Universal Testing Machine',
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
      },
    ],
    createdBy: 'u-creator',
    ...overrides,
  };
}

// This project has no global RTL setupFiles — cleanup is not automatic.
afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  m.useAuth.mockReturnValue({ currentUser: ME, isAdmin: false, loading: false });
  m.getAllUsers.mockResolvedValue(ALL_USERS);
  m.assignJob.mockResolvedValue(undefined);
  m.logJobAction.mockResolvedValue(undefined);
  m.logStaffAction.mockResolvedValue(undefined);
  m.notifyJobAssigned.mockResolvedValue(undefined);
  m.notifyJobUnassigned.mockResolvedValue(undefined);
  m.notifyJobMessage.mockResolvedValue(undefined);
  m.getDoc.mockResolvedValue({ exists: () => false, data: () => ({}) });
  m.perms.assign.hasPermission = true;
  m.perms.edit.hasPermission = true;
  m.perms.other.hasPermission = true;
  m.users.users = ALL_USERS;
  m.txStoredJob = {};
});

// ── Part 1: the modal ──

async function openModal(job: any) {
  const onSuccess = vi.fn();
  const onClose = vi.fn();
  render(<JobAssignmentModal job={job} isOpen onClose={onClose} onSuccess={onSuccess} />);
  await screen.findByRole('option', { name: /Ann Smith/ });
  return { onSuccess, onClose };
}

const staffSelect = () => screen.getByLabelText(/Assign To/) as HTMLSelectElement;
const dateInput = () => screen.getByLabelText(/Expected Finish Date/) as HTMLInputElement;
const pick = (uid: string) => fireEvent.change(staffSelect(), { target: { value: uid } });
const setDate = (value: string) => fireEvent.change(dateInput(), { target: { value } });
const submitModal = () =>
  fireEvent.submit(screen.getByRole('button', { name: 'Assign Job' }).closest('form')!);

describe('JobAssignmentModal (Phase 46E)', () => {
  it('lists the person assigning, so they can assign the job to themselves', async () => {
    const { onSuccess } = await openModal(savedJob());

    expect(screen.getByRole('option', { name: /Mia Manager \(you\)/ })).toBeTruthy();

    pick('u-me');
    setDate('2026-10-15');
    submitModal();

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(m.assignJob).toHaveBeenCalledWith('job-1', 'u-me', 'u-me', '2026-10-15');
    expect(m.notifyJobAssigned).toHaveBeenCalledWith('JOB-001', 'Test job', 'u-me', 'u-me');
  });

  it('a first assignment notifies only the new person', async () => {
    const { onSuccess } = await openModal(savedJob());
    expect(staffSelect().value).toBe('');

    pick('u-ann');
    setDate('2026-10-15');
    submitModal();

    await waitFor(() =>
      expect(onSuccess).toHaveBeenCalledWith({
        assignedStaff: 'u-ann',
        expectedFinishDate: '2026-10-15',
        assigneeName: 'Ann Smith',
      })
    );
    expect(m.notifyJobAssigned).toHaveBeenCalledTimes(1);
    expect(m.notifyJobAssigned).toHaveBeenCalledWith('JOB-001', 'Test job', 'u-ann', 'u-me');
    expect(m.notifyJobUnassigned).not.toHaveBeenCalled();
    expect(m.notifyJobMessage).not.toHaveBeenCalled();
    expect(m.logJobAction).toHaveBeenCalledWith(
      'job-1',
      'assigned',
      { assignedTo: 'u-ann', previousAssignee: null, expectedFinishDate: '2026-10-15' },
      ME
    );
    expect(m.logStaffAction.mock.calls.some((c) => c[1] === 'unassigned')).toBe(false);
  });

  // The previous person may be stored as a user id or, on older jobs, as a name.
  it.each([
    ['a user id', 'u-ann'],
    ['a legacy name', 'Ann Smith'],
  ])('a reassignment notifies the new person and the previous one (stored as %s)', async (_label, stored) => {
    const { onSuccess } = await openModal(savedJob({ assignedStaff: stored, expectedFinishDate: '2026-10-12' }));
    expect(staffSelect().value).toBe('u-ann');

    pick('u-bob');
    submitModal();

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(m.notifyJobAssigned).toHaveBeenCalledTimes(1);
    expect(m.notifyJobAssigned).toHaveBeenCalledWith('JOB-001', 'Test job', 'u-bob', 'u-me');
    expect(m.notifyJobUnassigned).toHaveBeenCalledTimes(1);
    expect(m.notifyJobUnassigned).toHaveBeenCalledWith('JOB-001', 'Test job', 'u-ann', 'Bob Builder', 'u-me');
    expect(m.logJobAction).toHaveBeenCalledWith(
      'job-1',
      'assigned',
      { assignedTo: 'u-bob', previousAssignee: 'u-ann', expectedFinishDate: '2026-10-12' },
      ME
    );
    expect(m.logStaffAction).toHaveBeenCalledWith('u-ann', 'unassigned', 'job-1', { reassignedTo: 'u-bob' }, ME);
  });

  it('the same person with a new date gets one notification, and nobody else', async () => {
    const { onSuccess } = await openModal(savedJob({ assignedStaff: 'u-ann', expectedFinishDate: '2026-10-12' }));
    expect(staffSelect().value).toBe('u-ann');
    expect(dateInput().value).toBe('2026-10-12');

    setDate('2026-10-20');
    submitModal();

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(m.assignJob).toHaveBeenCalledWith('job-1', 'u-ann', 'u-me', '2026-10-20');
    expect(m.notifyJobAssigned).toHaveBeenCalledWith('JOB-001', 'Test job', 'u-ann', 'u-me');
    expect(notificationCount()).toBe(1);
    expect(m.logStaffAction.mock.calls.some((c) => c[1] === 'unassigned')).toBe(false);
  });

  it('a previous value that matches no user is logged as it was, and nobody is told', async () => {
    const { onSuccess } = await openModal(savedJob({ assignedStaff: 'Someone Who Left' }));
    // Nothing the list can show is pre-selected.
    expect(staffSelect().value).toBe('');

    pick('u-ann');
    setDate('2026-10-15');
    submitModal();

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(m.logJobAction).toHaveBeenCalledWith(
      'job-1',
      'assigned',
      { assignedTo: 'u-ann', previousAssignee: 'Someone Who Left', expectedFinishDate: '2026-10-15' },
      ME
    );
    expect(m.notifyJobUnassigned).not.toHaveBeenCalled();
  });

  it('a failing notification (or log) still reports success, and the other steps still run', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    m.notifyJobAssigned.mockRejectedValue(new Error('offline'));
    m.logJobAction.mockRejectedValue(new Error('rules not deployed'));
    const { onSuccess, onClose } = await openModal(savedJob({ assignedStaff: 'u-ann' }));

    pick('u-bob');
    setDate('2026-10-15');
    submitModal();

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(onClose).toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
    // The step after the failed one still went out.
    expect(m.notifyJobUnassigned).toHaveBeenCalledWith('JOB-001', 'Test job', 'u-ann', 'Bob Builder', 'u-me');
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('a failing assignJob reports the error and sends no notification', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    m.assignJob.mockRejectedValue(new Error('Missing or insufficient permissions.'));
    const { onSuccess, onClose } = await openModal(savedJob({ assignedStaff: 'u-ann' }));

    pick('u-bob');
    setDate('2026-10-15');
    submitModal();

    expect((await screen.findByRole('alert')).textContent).toContain('Missing or insufficient permissions.');
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(notificationCount()).toBe(0);
    expect(m.logJobAction).not.toHaveBeenCalled();
    expect(m.logStaffAction).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

// ── Part 2: the job form ──

function renderJobModal(job: any) {
  m.txStoredJob = job ?? {};
  return render(<JobModal job={job} customers={[]} onClose={() => {}} onSuccess={() => {}} />);
}

const assignButton = () => screen.queryByRole('button', { name: /^(Assign|Reassign)$/ }) as HTMLButtonElement | null;

describe('JobModal — the Assigned Staff row (Phase 46E)', () => {
  it('without "Assign jobs": name and date shown, no button, and Save writes neither field', async () => {
    m.perms.assign.hasPermission = false;
    // Stored as a legacy name: the form maps it to the user id, so writing the
    // form value back would CHANGE the field — which the new rule refuses.
    renderJobModal(savedJob({ assignedStaff: 'Ann Smith', expectedFinishDate: '2026-10-15' }));

    expect(screen.getByTestId('assigned-staff-name').textContent).toBe('Ann Smith');
    expect(screen.getByTestId('expected-finish-date').textContent).toBe('Expected finish: 15/10/2026');
    expect(assignButton()).toBeNull();
    expect(screen.queryByRole('combobox', { name: /Assigned Staff/ })).toBeNull();

    fireEvent.click(screen.getByTitle('Update Job'));

    await waitFor(() => expect(m.txUpdate).toHaveBeenCalledTimes(1));
    const written = m.txUpdate.mock.calls[0][1] as Record<string, unknown>;
    expect(written.title).toBe('Test job'); // it is the job Save
    expect(written).not.toHaveProperty('assignedStaff');
    expect(written).not.toHaveProperty('expectedFinishDate');
  });

  it('with "Assign jobs": Assign updates the form without losing other unsaved edits', async () => {
    renderJobModal(savedJob());
    expect(screen.getByTestId('assigned-staff-name').textContent).toBe('Not assigned');
    expect(screen.getByTestId('expected-finish-date').textContent).toBe('Expected finish: —');

    // An unsaved edit elsewhere in the form.
    fireEvent.change(screen.getByDisplayValue('Test job'), { target: { value: 'Edited title' } });

    fireEvent.click(assignButton()!);
    await screen.findByRole('option', { name: /Ann Smith/ });
    m.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => savedJob({ assignedStaff: 'u-ann', expectedFinishDate: '2026-10-20' }),
    });
    pick('u-ann');
    setDate('2026-10-20');
    submitModal();

    await waitFor(() =>
      expect(screen.getByTestId('expected-finish-date').textContent).toBe('Expected finish: 20/10/2026')
    );
    expect(m.assignJob).toHaveBeenCalledWith('job-1', 'u-ann', 'u-me', '2026-10-20');
    expect(screen.getByTestId('assigned-staff-name').textContent).toBe('Ann Smith');
    expect(screen.getByDisplayValue('Edited title')).toBeTruthy();
    expect(assignButton()!.textContent).toBe('Reassign');
    // The assignment did not go through the job Save.
    expect(m.txUpdate).not.toHaveBeenCalled();
    expect(screen.queryByRole('heading', { name: 'Assign Job' })).toBeNull();
  });

  it('"Assign jobs" works without "Edit jobs": the button is enabled while the form is read-only', () => {
    m.perms.edit.hasPermission = false;
    renderJobModal(savedJob({ assignedStaff: 'u-ann' }));

    // A disabled <fieldset> disables every control inside it, and an element's
    // own `.disabled` does not show that — so check where each one sits.
    const button = assignButton()!;
    expect(button.textContent).toBe('Reassign');
    expect(button.disabled).toBe(false);
    expect(button.closest('fieldset[disabled]')).toBeNull();
    expect(screen.getByDisplayValue('Test job').closest('fieldset[disabled]')).not.toBeNull();
  });

  it('a new job: "Assign after the job is saved." and no button', () => {
    renderJobModal(null);

    expect(screen.getByTestId('assigned-staff-name').textContent).toBe('Not assigned');
    expect(screen.getByText('Assign after the job is saved.')).toBeTruthy();
    expect(assignButton()).toBeNull();
  });

  it.each(['Void', 'Superseded'])('a %s job: no button', (status) => {
    renderJobModal(savedJob({ status, assignedStaff: 'u-ann' }));

    expect(screen.getByTestId('assigned-staff-name').textContent).toBe('Ann Smith');
    expect(assignButton()).toBeNull();
  });

  it('opening a job does not read the staff list until Assign is pressed', () => {
    renderJobModal(savedJob());

    expect(m.getAllUsers).not.toHaveBeenCalled();
  });
});
