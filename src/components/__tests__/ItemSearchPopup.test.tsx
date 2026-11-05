/** @vitest-environment jsdom */
/**
 * Phase 55 — the Item Search popup: list, filter, pick, close; and how the
 * Job form wires it in (second half of the file).
 *
 * JobModal mocks copied from JobModal.phase50h3.test.tsx; only jobService
 * (adds getAllJobs) and getConfigByEquipmentName are made controllable.
 */

import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react';
import type { Customer, Equipment, Job } from '../../types';
import type { PreviousCertificate } from '../../utils/previousCertificates';
import { ItemSearchPopup } from '../ItemSearchPopup';

const mockUseAuth = vi.fn();
const mockGetAllJobs = vi.fn();
const mockGetConfigByEquipmentName = vi.fn();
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
    getConfigByEquipmentName: (...args: unknown[]) => mockGetConfigByEquipmentName(...args),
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
  jobService: { deleteJob: vi.fn(), getAllJobs: (...args: unknown[]) => mockGetAllJobs(...args) },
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

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function cert(certificateNumber: string, over: Partial<Equipment> = {}, calibrationDate = '2026-03-04'): PreviousCertificate {
  return {
    key: `job::${certificateNumber}`,
    certificateNumber,
    jobDocId: 'job',
    jobId: `JOB-${certificateNumber}`,
    calibrationDate,
    item: {
      id: certificateNumber,
      name: 'Universal Testing Machine',
      manufacturer: '',
      model: '',
      serialNumber: 'SN-1',
      calibrationPoint: '',
      calibrationMethods: '',
      accessories: '',
      machineLocation: '',
      remark: '',
      ...over,
    },
  };
}

const LIST = [cert('CAL-002', { name: 'Gauge', serialNumber: 'SN-9' }, '2026-05-06'), cert('frc-001', {}, '')];

function renderPopup(props: Partial<React.ComponentProps<typeof ItemSearchPopup>> = {}) {
  const onSelect = vi.fn();
  const onClose = vi.fn();
  render(
    <ItemSearchPopup
      itemNumber={2}
      certificates={LIST}
      loading={false}
      error=""
      onSelect={onSelect}
      onClose={onClose}
      {...props}
    />
  );
  return { onSelect, onClose };
}

const rowButtons = () =>
  Array.from(screen.getByTestId('item-search-list').querySelectorAll('button')) as HTMLButtonElement[];

describe('ItemSearchPopup (Phase 55)', () => {
  it('shows the title, and each row in the given order with its details', () => {
    renderPopup();
    expect(screen.getByText('Find previous certificate — Item 2')).toBeTruthy();
    const rows = rowButtons();
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain('CAL-002');
    expect(rows[0].textContent).toContain('Gauge');
    expect(rows[0].textContent).toContain('S/N SN-9');
    expect(rows[0].textContent).toContain('06/05/2026');
    expect(rows[0].textContent).toContain('Job JOB-CAL-002');
    expect(rows[1].textContent).toContain('frc-001');
    expect(rows[1].textContent).toContain('—');
  });

  it('the certificate number is bold', () => {
    renderPopup();
    expect(screen.getByText('CAL-002').className).toContain('font-bold');
  });

  it('typing filters the list by certificate number, case-insensitively', () => {
    renderPopup();
    const input = screen.getByPlaceholderText('Certificate number');
    fireEvent.change(input, { target: { value: 'FRC' } });
    const rows = rowButtons();
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain('frc-001');
  });

  it('the filter input has focus when the popup opens', () => {
    renderPopup();
    expect(document.activeElement).toBe(screen.getByPlaceholderText('Certificate number'));
  });

  it('clicking a row calls onSelect with that row', () => {
    const { onSelect, onClose } = renderPopup();
    fireEvent.click(rowButtons()[1]);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(LIST[1]);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('the list sits in a scroll box', () => {
    renderPopup();
    const box = screen.getByTestId('item-search-list');
    expect(box.className).toContain('overflow-y-auto');
    expect(box.className).toContain('max-h-80');
  });

  it('shows the empty text when the customer has no certificates', () => {
    renderPopup({ certificates: [] });
    expect(screen.getByText('No previous certificates for this customer.')).toBeTruthy();
    expect(rowButtons()).toHaveLength(0);
  });

  it('shows the no-match text when the filter matches nothing', () => {
    renderPopup();
    fireEvent.change(screen.getByPlaceholderText('Certificate number'), { target: { value: ' zzz ' } });
    expect(screen.getByText('No certificate matches “zzz”.')).toBeTruthy();
    expect(rowButtons()).toHaveLength(0);
  });

  it('shows the loading text while loading', () => {
    renderPopup({ loading: true });
    expect(screen.getByText('Loading previous certificates…')).toBeTruthy();
    expect(rowButtons()).toHaveLength(0);
  });

  it('shows the error text', () => {
    renderPopup({ error: 'Could not load previous certificates.' });
    expect(screen.getByText('Could not load previous certificates.')).toBeTruthy();
  });

  it('a backdrop click calls onClose; a click inside the box does not', () => {
    const { onClose } = renderPopup();
    fireEvent.click(screen.getByRole('dialog'));
    fireEvent.click(screen.getByText('Find previous certificate — Item 2'));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('item-search-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('a click inside the box does not reach a parent handler', () => {
    const parent = vi.fn();
    render(
      <div onClick={parent}>
        <ItemSearchPopup itemNumber={1} certificates={LIST} loading={false} error="" onSelect={() => {}} onClose={() => {}} />
      </div>
    );
    fireEvent.click(screen.getByRole('dialog'));
    expect(parent).not.toHaveBeenCalled();
  });

  it('Cancel calls onClose', () => {
    const { onClose } = renderPopup();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

// ─── JobModal wiring ──────────────────────────────────────────────────────────

const FIND_TITLE = 'Fill this item from a previous certificate';
const NO_CUSTOMER_TITLE = 'Pick the customer from the customer list first';
const HAS_CERT_TITLE = 'This item already has a certificate number';

function eq(over: Partial<Equipment>): Equipment {
  return {
    id: 'eq',
    name: '',
    manufacturer: '',
    model: '',
    serialNumber: '',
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
    ...over,
  };
}

function jobOf(over: Partial<Job>): Job {
  return {
    id: 'job',
    jobId: 'JOB-X',
    title: 'Test job',
    status: 'Completed',
    customerCode: 'C1',
    customerName: 'Acme',
    customerContact: 'Somchai',
    equipment: [],
    createdAt: new Date('2026-01-01T08:00:00Z'),
    updatedAt: new Date('2026-01-01T08:00:00Z'),
    createdBy: 'u1',
    ...over,
  };
}

const OLD_UTM = eq({
  id: 'old-1',
  name: 'Universal Testing Machine',
  manufacturer: 'Instron',
  model: '5982',
  serialNumber: 'SN-UTM',
  assetTag: 'TAG-7',
  calibrationPoint: '0-100 kN',
  unit: 'kN',
  resolution: '0.01',
  calibrationMethods: 'ISO 7500-1',
  accessories: 'Load cell',
  machineLocation: 'Lab 2',
  remark: 'Old remark',
  certificateNumber: 'CAL-OLD-1',
  calibrationDate: '2025-04-01',
  equipmentTypeId: 'type-utm',
});
const OLD_GAUGE = eq({
  id: 'old-2',
  name: 'Pressure Gauge',
  manufacturer: 'WIKA',
  serialNumber: 'SN-PG',
  certificateNumber: 'CAL-OLD-2',
  calibrationDate: '2024-04-01',
});

const OTHER_JOBS: Job[] = [
  jobOf({ id: 'prev-1', jobId: 'JOB-PREV-1', equipment: [OLD_UTM] }),
  jobOf({ id: 'prev-2', jobId: 'JOB-PREV-2', equipment: [OLD_GAUGE] }),
  jobOf({ id: 'void', status: 'Void', equipment: [eq({ id: 'v', certificateNumber: 'CAL-VOID' })] }),
  jobOf({ id: 'other', customerCode: 'C2', equipment: [eq({ id: 'o', certificateNumber: 'CAL-OTHER' })] }),
];

function openJob(items: Equipment[]): Job {
  return jobOf({ id: 'open', jobId: 'JOB-OPEN', status: 'In Progress', equipment: items });
}

function renderJob(job: Job | null, customers: Customer[] = []) {
  render(<JobModal job={job} customers={customers} onClose={() => {}} onSuccess={() => {}} />);
}

const goToItems = () => fireEvent.click(screen.getByRole('tab', { name: /Items/i }));
const toTable = () => fireEvent.click(screen.getByTitle('Table view — review all at once'));
const popup = () => screen.getByRole('dialog');
const certRow = (certificateNumber: string) => within(popup()).getByText(certificateNumber).closest('button')!;
const inputValue = (placeholder: string) => (screen.getByPlaceholderText(placeholder) as HTMLInputElement).value;

describe('JobModal — Item Search wiring (Phase 55)', () => {
  beforeEach(() => {
    mockGetAllJobs.mockReset();
    mockGetConfigByEquipmentName.mockReset();
    mockGetConfigByEquipmentName.mockResolvedValue(null);
    mockUseAuth.mockReturnValue({ currentUser: { uid: 'u1', role: 'Admin' }, isAdmin: true, loading: false });
  });

  it('a new job without a customer: the search button is disabled and nothing is loaded', () => {
    mockGetAllJobs.mockResolvedValue(OTHER_JOBS);
    renderJob(null);
    goToItems();
    expect((screen.getAllByTitle(NO_CUSTOMER_TITLE).find((b) => b.textContent !== 'Register') as HTMLButtonElement).disabled).toBe(true);
    toTable();
    expect((screen.getByText('Find') as HTMLButtonElement).disabled).toBe(true);
    expect(mockGetAllJobs).not.toHaveBeenCalled();
  });

  it('a new job: picking a customer from the list loads the jobs once and enables the search', async () => {
    mockGetAllJobs.mockResolvedValue(OTHER_JOBS);
    renderJob(null, [{ id: 'c1', customerCode: 'C1', name: 'Acme' } as Customer]);
    fireEvent.click(screen.getByRole('tab', { name: /Customer/i }));
    fireEvent.change(document.getElementById('job-customer-company')!, { target: { value: 'Acm' } });
    fireEvent.mouseDown(within(screen.getByRole('listbox')).getByText('Acme'));
    await waitFor(() => expect(mockGetAllJobs).toHaveBeenCalledTimes(1));
    goToItems();
    const button = screen.getByTitle(FIND_TITLE) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    fireEvent.click(button);
    expect(certRow('CAL-OLD-1')).toBeTruthy();
    expect(certRow('CAL-OLD-2')).toBeTruthy();
    expect(mockGetAllJobs).toHaveBeenCalledTimes(1);
  });

  it("lists this customer's certificates newest first, without the open job, Void or other customers", async () => {
    mockGetAllJobs.mockResolvedValue([
      ...OTHER_JOBS,
      openJob([eq({ id: 'own', certificateNumber: 'CAL-OWN', calibrationDate: '2026-09-09' })]),
    ]);
    renderJob(openJob([eq({ id: 'own', certificateNumber: 'CAL-OWN' }), eq({ id: 'row-2' })]));
    goToItems();
    await waitFor(() => expect(mockGetAllJobs).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByTitle(FIND_TITLE));
    const text = popup().textContent ?? '';
    expect(text).toContain('Find previous certificate — Item 2');
    expect(text.indexOf('CAL-OLD-1')).toBeGreaterThan(-1);
    expect(text.indexOf('CAL-OLD-1')).toBeLessThan(text.indexOf('CAL-OLD-2'));
    expect(text).not.toContain('CAL-OWN');
    expect(text).not.toContain('CAL-VOID');
    expect(text).not.toContain('CAL-OTHER');
  });

  it('a row with a certificate number cannot be searched (card and table)', () => {
    mockGetAllJobs.mockResolvedValue(OTHER_JOBS);
    renderJob(openJob([eq({ id: 'r1', certificateNumber: 'CAL-NEW-9' })]));
    goToItems();
    expect((screen.getAllByTitle(HAS_CERT_TITLE).find((b) => b.textContent !== 'Register') as HTMLButtonElement).disabled).toBe(true);
    toTable();
    expect((screen.getByText('Find') as HTMLButtonElement).disabled).toBe(true);
  });

  it('picking a certificate fills an empty row without asking; certificate number and date stay', async () => {
    mockGetAllJobs.mockResolvedValue(OTHER_JOBS);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderJob(openJob([eq({ id: 'row-1', calibrationDate: '2026-10-20' })]));
    goToItems();
    toTable();
    await waitFor(() => expect(mockGetAllJobs).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByText('Find'));
    fireEvent.click(certRow('CAL-OLD-1'));

    expect(confirm).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(inputValue('Type…')).toBe('Universal Testing Machine');
    expect(inputValue('Manufacturer')).toBe('Instron');
    expect(inputValue('Model')).toBe('5982');
    expect(inputValue('S/N')).toBe('SN-UTM');
    expect(inputValue('Tag')).toBe('TAG-7');
    expect(inputValue('Point')).toBe('0-100 kN');
    expect(inputValue('Methods')).toBe('ISO 7500-1');
    expect(inputValue('Location')).toBe('Lab 2');
    expect(inputValue('Accessories')).toBe('Load cell');
    expect(inputValue('Remark')).toBe('Old remark');
    expect(inputValue('Cert. no.')).toBe('');
    const date = document.querySelector('tbody input[type="date"]') as HTMLInputElement;
    expect(date.value).toBe('2026-10-20');
    // The source had an equipment type, so no name lookup is needed.
    expect(mockGetConfigByEquipmentName).not.toHaveBeenCalled();
  });

  it('a source without an equipment type resolves the type from the copied name', async () => {
    mockGetAllJobs.mockResolvedValue(OTHER_JOBS);
    renderJob(openJob([eq({ id: 'row-1' })]));
    goToItems();
    await waitFor(() => expect(mockGetAllJobs).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByTitle(FIND_TITLE));
    fireEvent.click(certRow('CAL-OLD-2'));
    expect(mockGetConfigByEquipmentName).toHaveBeenCalledWith('Pressure Gauge');
  });

  it('a row with details asks first; No keeps it, Yes replaces it', async () => {
    mockGetAllJobs.mockResolvedValue(OTHER_JOBS);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderJob(openJob([eq({ id: 'row-1', manufacturer: 'Typed by hand' })]));
    goToItems();
    toTable();
    await waitFor(() => expect(mockGetAllJobs).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByText('Find'));
    fireEvent.click(certRow('CAL-OLD-1'));
    expect(confirm).toHaveBeenCalledWith('Replace the details in Item 1 with certificate CAL-OLD-1?');
    expect(inputValue('Manufacturer')).toBe('Typed by hand');

    confirm.mockReturnValue(true);
    fireEvent.click(certRow('CAL-OLD-1'));
    expect(inputValue('Manufacturer')).toBe('Instron');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a failed load is not retried by itself; each opening of the popup after a failure retries', async () => {
    mockGetAllJobs
      .mockRejectedValueOnce(new Error('offline'))
      .mockRejectedValueOnce(new Error('still offline'))
      .mockResolvedValue(OTHER_JOBS);
    renderJob(openJob([eq({ id: 'row-1' })]));
    goToItems();
    await waitFor(() => expect(mockGetAllJobs).toHaveBeenCalledTimes(1));
    await new Promise((r) => setTimeout(r, 20));
    expect(mockGetAllJobs).toHaveBeenCalledTimes(1);

    // First opening after the failed background load: retry, which fails too.
    fireEvent.click(screen.getByTitle(FIND_TITLE));
    expect(await within(popup()).findByText('Could not load previous certificates.')).toBeTruthy();
    expect(mockGetAllJobs).toHaveBeenCalledTimes(2);

    // Opened again: retry, which works.
    fireEvent.click(within(popup()).getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByTitle(FIND_TITLE));
    expect(await within(popup()).findByText('CAL-OLD-1')).toBeTruthy();
    expect(mockGetAllJobs).toHaveBeenCalledTimes(3);
  });

  it('a service that throws synchronously (no getAllJobs) is caught: error text, no retry loop', () => {
    mockGetAllJobs.mockImplementation(() => {
      throw new TypeError('jobService.getAllJobs is not a function');
    });
    renderJob(openJob([eq({ id: 'row-1' })]));
    goToItems();
    expect(mockGetAllJobs).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTitle(FIND_TITLE));
    expect(within(popup()).getByText('Could not load previous certificates.')).toBeTruthy();
  });

  it('Cancel closes the popup without changing the row', async () => {
    mockGetAllJobs.mockResolvedValue(OTHER_JOBS);
    renderJob(openJob([eq({ id: 'row-1' })]));
    goToItems();
    toTable();
    await waitFor(() => expect(mockGetAllJobs).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByText('Find'));
    fireEvent.click(within(popup()).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(inputValue('Manufacturer')).toBe('');
  });
});
