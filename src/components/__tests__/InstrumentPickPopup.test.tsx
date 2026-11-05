/** @vitest-environment jsdom */
/**
 * Phase 68C — the Job form picks the instrument from the customer's register:
 * pure helpers (instrumentPick.ts), the popup (list + register form), and how
 * the Job form wires it in.
 *
 * JobModal mocks copied from ItemSearchPopup.test.tsx; customerInstrumentService
 * is mocked as well.
 */

import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react';
import type { Equipment, Job } from '../../types';
import type { CustomerInstrument, InstrumentFields, InstrumentListItem } from '../../services/customerInstrumentList';
import {
  filterInstrumentChoices,
  fillFromInstrument,
  instrumentChoices,
  instrumentPickNeedsConfirm,
  storedSerialClash,
} from '../../utils/instrumentPick';
import { InstrumentPickPopup } from '../InstrumentPickPopup';

const mockUseAuth = vi.fn();
const mockGetAllJobs = vi.fn();
const mockGetConfigByEquipmentName = vi.fn();
const mockSubscribe = vi.fn();
const mockFindByDossier = vi.fn();
const mockSave = vi.fn();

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

vi.mock('../../services/customerInstrumentService', () => ({
  subscribeToCustomerInstruments: (...args: unknown[]) => mockSubscribe(...args),
  findInstrumentByDossierKey: (...args: unknown[]) => mockFindByDossier(...args),
  saveCustomerInstrument: (...args: unknown[]) => mockSave(...args),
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

// ─── Fixtures ────────────────────────────────────────────────────────────────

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

function fields(over: Partial<InstrumentFields> = {}): InstrumentFields {
  return {
    name: '',
    dossierNo: '',
    serialNumber: '',
    assetTag: '',
    manufacturer: '',
    model: '',
    type: '',
    location: '',
    softwareName: '',
    softwareVersion: '',
    ...over,
  };
}

function stored(over: Partial<CustomerInstrument> = {}): CustomerInstrument {
  const f = fields({
    name: 'Universal Testing Machine',
    dossierNo: 'D-100',
    serialNumber: 'SN-STORED',
    assetTag: 'TAG-S',
    manufacturer: 'Instron',
    model: '5982',
    type: 'BT-2',
    location: 'Lab 1',
    ...over,
  });
  return {
    id: 'doc-1',
    customerCode: 'C1',
    serialKey: f.serialNumber.trim().toUpperCase(),
    dossierKey: f.dossierNo.trim().toUpperCase(),
    ...f,
    ...over,
  };
}

const TODAY = new Date('2026-11-04T08:00:00');

const C1_JOBS: Job[] = [
  jobOf({
    id: 'j1',
    jobId: 'JOB-1',
    equipment: [
      eq({ id: 'a', name: 'Force', serialNumber: ' ab1 ', manufacturer: 'Old', calibrationDate: '2025-01-10' }),
      eq({ id: 'n', name: 'Force', serialNumber: '  ', calibrationDate: '2025-01-10' }),
    ],
  }),
  jobOf({
    id: 'j2',
    jobId: 'JOB-2',
    equipment: [
      eq({
        id: 'b',
        name: 'Crosshead Speed',
        serialNumber: 'AB1',
        manufacturer: 'Zwick',
        model: 'Z050',
        assetTag: 'T-9',
        machineLocation: 'Bay 3',
        calibrationDate: '2026-02-01',
      }),
    ],
  }),
  jobOf({
    id: 'other',
    customerCode: 'C2',
    equipment: [eq({ id: 'o', name: 'Force', serialNumber: 'OTHER-1', calibrationDate: '2026-01-01' })],
  }),
];

// ─── 1–5 Pure helpers ────────────────────────────────────────────────────────

describe('instrumentPick (Phase 68C)', () => {
  it('1 choices: one item per serial of this customer; other customers and empty serials are left out', () => {
    const items = instrumentChoices(C1_JOBS, 'C1', [stored(), stored({ id: 'x', customerCode: 'C2', serialNumber: 'SN-C2' })], TODAY);
    expect(items).toHaveLength(2);
    expect(items.map((i) => i.serialKey).sort()).toEqual(['AB1', 'SN-STORED']);
    const ab1 = items.find((i) => i.serialKey === 'AB1')!;
    expect(ab1.instrument).toBeNull();
    // Newest calibration's values.
    expect(ab1.display.manufacturer).toBe('Zwick');
    expect(items.some((i) => i.serialKey === 'OTHER-1' || i.serialKey === 'SN-C2')).toBe(false);
  });

  it('2 fill values come from display; name is not in the result', () => {
    const fill = fillFromInstrument(
      fields({ name: 'UTM', serialNumber: 'S1', manufacturer: 'M', model: 'X', assetTag: 'T', location: 'L', dossierNo: 'D' })
    );
    expect(fill).toEqual({ manufacturer: 'M', model: 'X', serialNumber: 'S1', assetTag: 'T', machineLocation: 'L' });
    expect('name' in fill).toBe(false);
  });

  it('3 needs-confirm: false when the five fields are empty or spaces, true when any one is set', () => {
    expect(instrumentPickNeedsConfirm(eq({ name: 'Force', remark: 'x', manufacturer: '  ', machineLocation: ' ' }))).toBe(false);
    for (const key of ['manufacturer', 'model', 'serialNumber', 'assetTag', 'machineLocation'] as const) {
      expect(instrumentPickNeedsConfirm(eq({ [key]: 'v' }))).toBe(true);
    }
    expect(instrumentPickNeedsConfirm({ ...eq({}), assetTag: undefined })).toBe(false);
  });

  it('4 filter: name or serial, ignoring case; empty text returns all', () => {
    const items = instrumentChoices(C1_JOBS, 'C1', [stored()], TODAY);
    expect(filterInstrumentChoices(items, '')).toHaveLength(2);
    expect(filterInstrumentChoices(items, '  ')).toHaveLength(2);
    expect(filterInstrumentChoices(items, 'ab').map((i) => i.serialKey)).toEqual(['AB1']);
    expect(filterInstrumentChoices(items, 'TESTING').map((i) => i.serialKey)).toEqual(['SN-STORED']);
    expect(filterInstrumentChoices(items, 'zzz')).toHaveLength(0);
  });

  it('5 register check: a stored instrument with the same serial key refuses; a job-only instrument does not', () => {
    const items = instrumentChoices(C1_JOBS, 'C1', [stored()], TODAY);
    expect(storedSerialClash(items, ' sn-stored ')).toBe(true);
    expect(storedSerialClash(items, 'ab1')).toBe(false);
    expect(storedSerialClash(items, 'NEW-1')).toBe(false);
  });
});

// ─── 6–9 Popup ───────────────────────────────────────────────────────────────

const ITEMS: InstrumentListItem[] = instrumentChoices(C1_JOBS, 'C1', [stored()], TODAY);

function renderPopup(props: Partial<React.ComponentProps<typeof InstrumentPickPopup>> = {}) {
  const onPick = vi.fn();
  const onClose = vi.fn();
  render(
    <InstrumentPickPopup
      itemNumber={2}
      customerCode="C1"
      items={ITEMS}
      loading={false}
      error=""
      canRegister
      row={eq({ serialNumber: ' NEW-7 ', manufacturer: 'Shimadzu', model: 'AG-X', assetTag: 'A-1', machineLocation: 'Room 5' })}
      onPick={onPick}
      onClose={onClose}
      {...props}
    />
  );
  return { onPick, onClose };
}

const listRows = () =>
  Array.from(screen.getByTestId('instrument-pick-list').querySelectorAll('button')) as HTMLButtonElement[];
const field = (label: string) => screen.getByLabelText(new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}`)) as HTMLInputElement;
const fillRegisterForm = (over: Record<string, string> = {}) => {
  const values: Record<string, string> = {
    'Machine/Equipment Name': ' UTM 2 ',
    'Dossier No.': 'D-200',
    ...over,
  };
  for (const [label, value] of Object.entries(values)) fireEvent.change(field(label), { target: { value } });
};

describe('InstrumentPickPopup (Phase 68C)', () => {
  beforeEach(() => {
    mockFindByDossier.mockReset();
    mockSave.mockReset();
  });

  it('6 lists the items with the Incomplete badge; clicking one calls onPick with the fill values', () => {
    const { onPick, onClose } = renderPopup();
    expect(screen.getByText('Pick instrument — Item 2')).toBeTruthy();
    const rows = listRows();
    expect(rows).toHaveLength(2);
    const jobOnly = rows.find((r) => r.textContent?.includes('AB1'))!;
    const complete = rows.find((r) => r.textContent?.includes('SN-STORED'))!;
    expect(jobOnly.textContent).toContain('Incomplete');
    expect(complete.textContent).not.toContain('Incomplete');
    expect(complete.textContent).toContain('Instron');
    expect(complete.textContent).toContain('Lab 1');

    fireEvent.click(complete);
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith(
      { manufacturer: 'Instron', model: '5982', serialNumber: 'SN-STORED', assetTag: 'TAG-S', machineLocation: 'Lab 1' },
      'list'
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it('6b the filter matches name or serial, ignoring case', () => {
    renderPopup();
    fireEvent.change(screen.getByPlaceholderText('Name or Serial No.'), { target: { value: 'ab' } });
    expect(listRows()).toHaveLength(1);
    expect(listRows()[0].textContent).toContain('AB1');
  });

  it('6c backdrop click and Cancel close the popup; a click inside does not', () => {
    const { onClose } = renderPopup();
    fireEvent.click(screen.getByRole('dialog'));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('instrument-pick-backdrop'));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('7 register: missing required fields → message names the labels, nothing saved', async () => {
    renderPopup();
    fireEvent.click(screen.getByRole('button', { name: '+ Register new instrument' }));
    // Pre-filled from the row.
    expect(field('Serial No.').value).toBe(' NEW-7 ');
    expect(field('Manufacturer').value).toBe('Shimadzu');
    expect(field('Model').value).toBe('AG-X');
    expect(field('Asset Tag/ID').value).toBe('A-1');
    expect(field('Location').value).toBe('Room 5');
    expect(field('Machine/Equipment Name').value).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'Save instrument' }));
    expect(await screen.findByText('Please fill in: Machine/Equipment Name, Dossier No..')).toBeTruthy();
    expect(mockSave).not.toHaveBeenCalled();
    expect(mockFindByDossier).not.toHaveBeenCalled();
  });

  it("7b register: a serial already stored in this customer's register is refused", async () => {
    renderPopup();
    fireEvent.click(screen.getByRole('button', { name: '+ Register new instrument' }));
    fillRegisterForm({ 'Serial No.': ' sn-stored ' });
    fireEvent.click(screen.getByRole('button', { name: 'Save instrument' }));
    expect(
      await screen.findByText(`Serial No. "sn-stored" is already in this customer's register — pick it from the list.`)
    ).toBeTruthy();
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('8 register: a duplicate Dossier No. → the instrument-page message, nothing saved', async () => {
    mockFindByDossier.mockResolvedValue(stored({ id: 'z', customerCode: 'C9', serialNumber: 'SN-Z' }));
    renderPopup();
    fireEvent.click(screen.getByRole('button', { name: '+ Register new instrument' }));
    fillRegisterForm({ 'Dossier No.': ' d-100 ' });
    fireEvent.click(screen.getByRole('button', { name: 'Save instrument' }));
    expect(await screen.findByText('Dossier No. "d-100" is already used by serial SN-Z of customer C9.')).toBeTruthy();
    expect(mockFindByDossier).toHaveBeenCalledWith('D-100');
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('9 register: success → saved with the customer code and null, then onPick with the saved values', async () => {
    mockFindByDossier.mockResolvedValue(null);
    let resolveSave: (id: string) => void = () => {};
    mockSave.mockImplementation(() => new Promise<string>((r) => (resolveSave = r)));
    const { onPick } = renderPopup();
    fireEvent.click(screen.getByRole('button', { name: '+ Register new instrument' }));
    fillRegisterForm();
    fireEvent.click(screen.getByRole('button', { name: 'Save instrument' }));

    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
    expect((screen.getByRole('button', { name: 'Saving…' }) as HTMLButtonElement).disabled).toBe(true);
    const [input, existingId] = mockSave.mock.calls[0];
    expect(existingId).toBeNull();
    expect(input).toMatchObject({
      customerCode: 'C1',
      name: ' UTM 2 ',
      dossierNo: 'D-200',
      serialNumber: ' NEW-7 ',
      manufacturer: 'Shimadzu',
      model: 'AG-X',
      assetTag: 'A-1',
      location: 'Room 5',
    });
    expect(onPick).not.toHaveBeenCalled();

    resolveSave('new-id');
    await waitFor(() => expect(onPick).toHaveBeenCalledTimes(1));
    expect(onPick).toHaveBeenCalledWith(
      { manufacturer: 'Shimadzu', model: 'AG-X', serialNumber: 'NEW-7', assetTag: 'A-1', machineLocation: 'Room 5' },
      'register'
    );
  });

  it('9b register: a failed save shows the message and does not fill', async () => {
    mockFindByDossier.mockResolvedValue(null);
    mockSave.mockRejectedValue(new Error('denied'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { onPick } = renderPopup();
    fireEvent.click(screen.getByRole('button', { name: '+ Register new instrument' }));
    fillRegisterForm();
    fireEvent.click(screen.getByRole('button', { name: 'Save instrument' }));
    expect(await screen.findByText('Could not save the instrument.')).toBeTruthy();
    expect(onPick).not.toHaveBeenCalled();
  });
});

// ─── 10–11 JobModal wiring ───────────────────────────────────────────────────

const NO_CUSTOMER_TITLE = 'Pick the customer from the customer list first';
const PICK_TITLE = "Pick this item's instrument from the customer's register";

function openJob(items: Equipment[]): Job {
  return jobOf({ id: 'open', jobId: 'JOB-OPEN', status: 'In Progress', equipment: items });
}

const goToItems = () => fireEvent.click(screen.getByRole('tab', { name: /Items/i }));
const toTable = () => fireEvent.click(screen.getByTitle('Table view — review all at once'));
const popup = () => screen.getByRole('dialog');
const inputValue = (placeholder: string) => (screen.getByPlaceholderText(placeholder) as HTMLInputElement).value;

describe('JobModal — Pick from register wiring (Phase 68C)', () => {
  beforeEach(() => {
    mockGetAllJobs.mockReset();
    mockGetConfigByEquipmentName.mockReset();
    mockGetConfigByEquipmentName.mockResolvedValue(null);
    mockSubscribe.mockReset();
    mockSubscribe.mockImplementation((_code: string, cb: (list: CustomerInstrument[]) => void) => {
      cb([stored()]);
      return () => {};
    });
    mockUseAuth.mockReturnValue({ currentUser: { uid: 'u1', role: 'Admin' }, isAdmin: true, loading: false });
  });

  it('10 a new job without a customer: the Register button is disabled with the Item Search reason (card and table)', () => {
    mockGetAllJobs.mockResolvedValue(C1_JOBS);
    render(<JobModal job={null} customers={[]} onClose={() => {}} onSuccess={() => {}} />);
    goToItems();
    const card = screen.getByText('Register').closest('button') as HTMLButtonElement;
    expect(card.disabled).toBe(true);
    expect(card.title).toBe(NO_CUSTOMER_TITLE);
    toTable();
    const table = screen.getByText('Register').closest('button') as HTMLButtonElement;
    expect(table.disabled).toBe(true);
    expect(table.title).toBe(NO_CUSTOMER_TITLE);
    expect(mockSubscribe).not.toHaveBeenCalled();
  });

  it('11 picking fills the five fields and leaves the Name unchanged; closing unsubscribes', async () => {
    mockGetAllJobs.mockResolvedValue(C1_JOBS);
    const unsubscribe = vi.fn();
    mockSubscribe.mockImplementation((_code: string, cb: (list: CustomerInstrument[]) => void) => {
      cb([stored()]);
      return unsubscribe;
    });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(
      <JobModal
        job={openJob([eq({ id: 'row-1', name: 'Force', equipmentTypeId: 'type-force', remark: 'keep' })])}
        customers={[]}
        onClose={() => {}}
        onSuccess={() => {}}
      />
    );
    goToItems();
    toTable();
    await waitFor(() => expect(mockGetAllJobs).toHaveBeenCalledTimes(1));
    expect(mockSubscribe).not.toHaveBeenCalled();

    const button = screen.getByText('Register').closest('button') as HTMLButtonElement;
    expect(button.title).toBe(PICK_TITLE);
    fireEvent.click(button);
    expect(mockSubscribe).toHaveBeenCalledWith('C1', expect.any(Function), expect.any(Function));
    expect(within(popup()).getByText('Pick instrument — Item 1')).toBeTruthy();

    fireEvent.click(within(popup()).getByText('SN-STORED').closest('button')!);
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(inputValue('Type…')).toBe('Force');
    expect(inputValue('Manufacturer')).toBe('Instron');
    expect(inputValue('Model')).toBe('5982');
    expect(inputValue('S/N')).toBe('SN-STORED');
    expect(inputValue('Tag')).toBe('TAG-S');
    expect(inputValue('Location')).toBe('Lab 1');
    expect(inputValue('Remark')).toBe('keep');
    expect(mockGetConfigByEquipmentName).not.toHaveBeenCalled();
  });

  it('11b a row with values asks first; Cancel keeps the row, OK replaces it', async () => {
    mockGetAllJobs.mockResolvedValue(C1_JOBS);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(
      <JobModal
        job={openJob([eq({ id: 'row-1', name: 'Force', machineLocation: 'Typed' })])}
        customers={[]}
        onClose={() => {}}
        onSuccess={() => {}}
      />
    );
    goToItems();
    toTable();
    await waitFor(() => expect(mockGetAllJobs).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByText('Register').closest('button')!);
    const row = () => within(popup()).getByText('SN-STORED').closest('button')!;
    fireEvent.click(row());
    expect(confirm).toHaveBeenCalledWith(
      'Replace Manufacturer, Model, Serial No., Asset Tag and Location in Item 1 with instrument SN-STORED?'
    );
    expect(inputValue('Location')).toBe('Typed');
    expect(popup()).toBeTruthy();

    confirm.mockReturnValue(true);
    fireEvent.click(row());
    expect(inputValue('Location')).toBe('Lab 1');
    expect(inputValue('Type…')).toBe('Force');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
