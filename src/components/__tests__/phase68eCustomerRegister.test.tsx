/** @vitest-environment jsdom */
/**
 * Phase 68E — register an instrument from the customer page (R29–R31):
 * the counts that add register-only instruments (pure), the Register modal,
 * and the customer page button.
 */

import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, act } from '@testing-library/react';
import {
  summarizeMachines,
  summarizeMachinesByCustomer,
  type CustomerEquipmentRow,
  type EquipmentRowStatus,
} from '../../services/customerEquipmentHistory';
import {
  buildInstrumentList,
  summarizeInstruments,
  summarizeInstrumentsByCustomer,
  type CustomerInstrument,
  type InstrumentListItem,
} from '../../services/customerInstrumentList';
import { RegisterInstrumentModal } from '../customers/RegisterInstrumentModal';
import { CustomerDetailPage } from '../../pages/CustomerDetailPage';

const mockNavigate = vi.fn();
const mockSubscribe = vi.fn();
const mockFindByDossier = vi.fn();
const mockSave = vi.fn();
const mockGetCustomerByCode = vi.fn();

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useParams: () => ({ customerCode: 'C1' }),
  Link: ({ children }: { children: unknown }) => children,
}));

vi.mock('../../services/customerInstrumentService', () => ({
  subscribeToCustomerInstruments: (...args: unknown[]) => mockSubscribe(...args),
  findInstrumentByDossierKey: (...args: unknown[]) => mockFindByDossier(...args),
  saveCustomerInstrument: (...args: unknown[]) => mockSave(...args),
}));

// Phase 68G ruling A: the Register form loads the Pop-up Lists; keep this test off the real Firestore.
vi.mock('../../services/popupListService', () => ({
  loadPopupList: vi.fn(async () => []),
}));

vi.mock('../../services/customerService', () => ({
  customerService: { getCustomerByCode: (...args: unknown[]) => mockGetCustomerByCode(...args) },
}));

vi.mock('../../services/customerPortalService', () => ({
  issuePortalCode: vi.fn(),
  removePortalCode: vi.fn(),
}));

vi.mock('../CustomerModal', () => ({
  CustomerModal: () => null,
}));

const STABLE_JOBS = { jobs: [] as unknown[], loading: false, error: null };
vi.mock('../../hooks/useJobs', () => ({
  useJobs: () => STABLE_JOBS,
}));

const STABLE_TOAST = { success: vi.fn(), error: vi.fn() };
vi.mock('../../hooks/useToast', () => ({
  useToast: () => STABLE_TOAST,
}));

const STABLE_PERMISSION = { hasPermission: false, loading: false };
vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => STABLE_PERMISSION,
}));

function row(over: Partial<CustomerEquipmentRow> = {}): CustomerEquipmentRow {
  const status: EquipmentRowStatus = over.status ?? 'not-due';
  return {
    jobDocId: 'job-1',
    jobId: 'J-1',
    customerCode: 'C1',
    customerName: 'Customer One',
    jobCustomerContact: '',
    jobCustomerPhone: '',
    jobCustomerEmail: '',
    equipmentName: 'Force',
    certificateNumber: '',
    manufacturer: '',
    model: '',
    serialNumber: 'S1',
    assetTag: '',
    machineLocation: '',
    calibrationDate: status === 'no-date' ? '' : '2026-06-01',
    dueDate: status === 'no-date' ? '' : '2027-06-01',
    daysUntilDue: status === 'no-date' ? null : 200,
    status,
    isLatest: true,
    ...over,
  };
}

function stored(over: Partial<CustomerInstrument> = {}): CustomerInstrument {
  return {
    id: 'inst-1',
    customerCode: 'C1',
    serialNumber: 'S2',
    serialKey: 'S2',
    name: 'UTM',
    dossierNo: 'D-1',
    dossierKey: 'D-1',
    assetTag: '',
    manufacturer: 'M',
    model: 'X',
    type: '',
    location: 'Lab',
    softwareName: '',
    softwareVersion: '',
    ...over,
  };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Phase 68E — counts with register-only instruments (pure)', () => {
  it('1 summarizeInstruments: one dated machine + one stored instrument with no rows → total 2; status counts unchanged', () => {
    const rows = [row({ serialNumber: 'S1', status: 'overdue' })];
    const base = summarizeMachines(rows);
    expect(summarizeInstruments(rows, [stored({ serialNumber: 'S2', serialKey: 'S2' })])).toEqual({
      total: 2,
      overdue: base.overdue,
      dueSoon: base.dueSoon,
      notDue: base.notDue,
    });
    expect(base).toEqual({ total: 1, overdue: 1, dueSoon: 0, notDue: 0 });
  });

  it("2 stored serial 'ab1 ' with a dated row 'AB1' → not added", () => {
    const rows = [row({ serialNumber: 'AB1', status: 'due-soon' })];
    const instruments = [stored({ serialNumber: 'ab1 ', serialKey: '' })];
    expect(summarizeInstruments(rows, instruments)).toEqual(summarizeMachines(rows));
    expect(summarizeInstrumentsByCustomer(rows, instruments)).toEqual(summarizeMachinesByCustomer(rows));
  });

  it("3 stored instrument whose rows are all 'no-date' → added once", () => {
    const rows = [
      row({ serialNumber: 'S2', status: 'no-date', equipmentName: 'Force' }),
      row({ serialNumber: 'S2', status: 'no-date', equipmentName: 'Speed' }),
    ];
    const instruments = [stored({ serialNumber: 'S2', serialKey: 'S2' })];
    expect(summarizeMachines(rows).total).toBe(0);
    expect(summarizeInstruments(rows, instruments)).toEqual({ total: 1, overdue: 0, dueSoon: 0, notDue: 0 });
    expect(summarizeInstrumentsByCustomer(rows, instruments)).toEqual([
      { customerCode: 'C1', customerName: 'Customer One', total: 1, overdue: 0, dueSoon: 0 },
    ]);
  });

  it('4 stored instrument of C2 with rows only under C1 → counted for C2 only', () => {
    const rows = [row({ customerCode: 'C1', serialNumber: 'S1', status: 'not-due' })];
    const instruments = [stored({ customerCode: 'C2', serialNumber: 'S1', serialKey: 'S1' })];
    expect(summarizeInstruments(rows, instruments)).toEqual({ total: 2, overdue: 0, dueSoon: 0, notDue: 1 });
    expect(summarizeInstrumentsByCustomer(rows, instruments)).toEqual([
      { customerCode: 'C1', customerName: 'Customer One', total: 1, overdue: 0, dueSoon: 0 },
      { customerCode: 'C2', customerName: '', total: 1, overdue: 0, dueSoon: 0 },
    ]);
  });

  it('5 summarizeInstrumentsByCustomer: register-only customer gets {total N, zeros}; same sort', () => {
    const rows = [
      row({ customerCode: 'C1', customerName: 'One', serialNumber: 'S1', status: 'overdue' }),
      row({ customerCode: 'C2', customerName: 'Two', serialNumber: 'S9', status: 'not-due' }),
    ];
    const instruments = [
      stored({ id: 'a', customerCode: 'C0', serialNumber: 'R1', serialKey: 'R1' }),
      stored({ id: 'b', customerCode: 'C0', serialNumber: 'R2', serialKey: 'R2' }),
      // The same serial stored twice for one customer counts once.
      stored({ id: 'c', customerCode: 'C0', serialNumber: 'r2', serialKey: 'R2' }),
      // No customer code: stays out, as rows with an empty code do.
      stored({ id: 'd', customerCode: '', serialNumber: 'R3', serialKey: 'R3' }),
    ];
    expect(summarizeInstrumentsByCustomer(rows, instruments)).toEqual([
      { customerCode: 'C1', customerName: 'One', total: 1, overdue: 1, dueSoon: 0 },
      { customerCode: 'C0', customerName: '', total: 2, overdue: 0, dueSoon: 0 },
      { customerCode: 'C2', customerName: 'Two', total: 1, overdue: 0, dueSoon: 0 },
    ]);
    expect(summarizeInstruments(rows, instruments)).toEqual({ total: 4, overdue: 1, dueSoon: 0, notDue: 1 });
  });

  it('6 no instruments → exactly summarizeMachines / summarizeMachinesByCustomer', () => {
    const rows = [
      row({ customerCode: 'C1', serialNumber: 'S1', status: 'overdue' }),
      row({ customerCode: 'C1', serialNumber: 'S1', status: 'not-due', equipmentName: 'Speed' }),
      row({ customerCode: 'C2', serialNumber: 'S5', status: 'due-soon' }),
      row({ customerCode: '', customerName: 'Walk-in', serialNumber: 'W1', status: 'not-due' }),
      row({ customerCode: 'C3', serialNumber: '', status: 'not-due' }),
      row({ customerCode: 'C3', serialNumber: 'S7', status: 'recalibrated', isLatest: false }),
    ];
    expect(summarizeInstruments(rows, [])).toEqual(summarizeMachines(rows));
    expect(summarizeInstrumentsByCustomer(rows, [])).toEqual(summarizeMachinesByCustomer(rows));
  });
});

const FILLED = {
  name: 'Universal Testing Machine',
  dossierNo: 'D-1',
  serialNumber: 'ab/1 x',
  manufacturer: 'Instron',
  model: '5982',
  location: 'Lab 2',
};

const LABELS: Record<keyof typeof FILLED, string> = {
  name: 'Machine/Equipment Name',
  dossierNo: 'Dossier No.',
  serialNumber: 'Serial No.',
  manufacturer: 'Manufacturer',
  model: 'Model',
  location: 'Location',
};

function fillRequired(values: Partial<typeof FILLED> = {}) {
  const all = { ...FILLED, ...values };
  for (const key of Object.keys(LABELS) as (keyof typeof FILLED)[]) {
    fireEvent.change(screen.getByLabelText(new RegExp(`^${LABELS[key].replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}`)), {
      target: { value: all[key] },
    });
  }
}

function renderModal(items: InstrumentListItem[] = [], onClose = vi.fn()) {
  render(<RegisterInstrumentModal customerCode="C1" customerName="Customer One" items={items} onClose={onClose} />);
  return onClose;
}

function saveButton(): HTMLButtonElement {
  return screen.getByRole('button', { name: /Save instrument|Saving…/ }) as HTMLButtonElement;
}

describe('Phase 68E — RegisterInstrumentModal', () => {
  it('shows the title with the customer name and ten empty inputs', () => {
    renderModal();
    expect(screen.getByRole('dialog', { name: 'Register instrument — Customer One' })).toBeTruthy();
    expect(screen.getByText('Register instrument — Customer One')).toBeTruthy();
    const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];
    expect(inputs).toHaveLength(10);
    expect(inputs.every((i) => i.value === '')).toBe(true);
  });

  it('7 missing required fields → "Please fill in: …", nothing saved', async () => {
    renderModal();
    fireEvent.click(saveButton());
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Please fill in: Machine/Equipment Name, Dossier No., Serial No., Manufacturer, Model, Location.'
    );
    expect(mockFindByDossier).not.toHaveBeenCalled();
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('8 Serial No. already stored for this customer → serial message, nothing saved', async () => {
    const { items } = buildInstrumentList('C1', [], [stored({ serialNumber: 'AB/1 X', serialKey: 'AB/1 X' })]);
    renderModal(items);
    fillRequired({ serialNumber: ' ab/1 x ' });
    fireEvent.click(saveButton());
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Serial No. "ab/1 x" is already in this customer\'s register.'
    );
    expect(mockFindByDossier).not.toHaveBeenCalled();
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('8b a serial known only from job rows is allowed (not stored yet)', async () => {
    const { items } = buildInstrumentList('C1', [row({ serialNumber: 'AB/1 X' })], []);
    mockFindByDossier.mockResolvedValue(null);
    mockSave.mockResolvedValue('new-id');
    renderModal(items);
    fillRequired();
    fireEvent.click(saveButton());
    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
  });

  it('9 duplicate Dossier No. → the instrument page message, nothing saved', async () => {
    mockFindByDossier.mockResolvedValue(stored({ serialNumber: 'X-9', customerCode: 'C9' }));
    renderModal();
    fillRequired({ dossierNo: ' d-1 ' });
    fireEvent.click(saveButton());
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Dossier No. "d-1" is already used by serial X-9 of customer C9.'
    );
    expect(mockFindByDossier).toHaveBeenCalledWith('D-1');
    expect(mockSave).not.toHaveBeenCalled();
    expect(saveButton().disabled).toBe(false);
  });

  it('10 success → saveCustomerInstrument(form + customerCode, null), then the instrument page opens; busy while saving', async () => {
    mockFindByDossier.mockResolvedValue(null);
    let resolveSave: (id: string) => void = () => {};
    mockSave.mockReturnValue(new Promise<string>((resolve) => (resolveSave = resolve)));
    const onClose = renderModal();
    fillRequired();
    fireEvent.click(saveButton());

    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
    expect(mockSave).toHaveBeenCalledWith(
      {
        ...FILLED,
        assetTag: '',
        type: '',
        softwareName: '',
        softwareVersion: '',
        customerCode: 'C1',
      },
      null
    );
    // While saving: Save disabled; Cancel and the overlay do nothing.
    expect(saveButton().disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByTestId('register-instrument-backdrop'));
    expect(onClose).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();

    await act(async () => resolveSave('new-id'));
    expect(mockNavigate).toHaveBeenCalledWith('/customers/C1/instruments/' + encodeURIComponent('AB/1 X'));
  });

  it('11 save fails → "Could not save the instrument.", no navigation', async () => {
    mockFindByDossier.mockResolvedValue(null);
    mockSave.mockRejectedValue(new Error('denied'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderModal();
    fillRequired();
    fireEvent.click(saveButton());
    expect((await screen.findByRole('alert')).textContent).toBe('Could not save the instrument.');
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(saveButton().disabled).toBe(false);
  });

  // App fix 14 (2026-12-16): a click on the overlay no longer closes the window.
  it('Cancel closes the modal when not saving; the overlay does not', () => {
    const onClose = renderModal();
    fireEvent.click(screen.getByTestId('register-instrument-backdrop'));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('Phase 68E — customer page "+ Register instrument"', () => {
  beforeEach(() => {
    mockGetCustomerByCode.mockResolvedValue({ id: 'C1', customerCode: 'C1', name: 'Customer One' });
  });

  it('12 shown when the list is empty; disabled until the instruments subscription has answered with a list', async () => {
    let answer: (list: CustomerInstrument[]) => void = () => {};
    let fail: (e: Error) => void = () => {};
    mockSubscribe.mockImplementation((_code: string, cb: typeof answer, onError: typeof fail) => {
      answer = cb;
      fail = onError;
      return () => {};
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});

    // 12a: the subscription fails → the page shows, the button is there but disabled.
    render(<CustomerDetailPage />);
    expect(screen.queryByRole('button', { name: '+ Register instrument' })).toBeNull();
    await act(async () => fail(new Error('denied')));
    const disabled = (await screen.findByRole('button', { name: '+ Register instrument' })) as HTMLButtonElement;
    expect(disabled.disabled).toBe(true);
    expect(disabled.title).not.toBe('');
    cleanup();

    // 12b: the subscription answers with an empty list → enabled, empty message shown too.
    render(<CustomerDetailPage />);
    await act(async () => answer([]));
    const button = (await screen.findByRole('button', { name: '+ Register instrument' })) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(screen.getByText('No calibrated equipment recorded for this customer yet.')).toBeTruthy();
    fireEvent.click(button);
    expect(screen.getByRole('dialog', { name: 'Register instrument — Customer One' })).toBeTruthy();
  });
});
