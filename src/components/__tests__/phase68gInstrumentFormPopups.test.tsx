/** @vitest-environment jsdom */
/**
 * Phase 68G — pop-ups in the three instrument forms (R32, R38, R39, R40):
 * the pure suggestion helpers, and the pop-ups in the customer-page Register
 * form, the Job form's "+ Register new instrument" and the instrument page Edit.
 *
 * popupListService.loadPopupList is mocked per collection. The collection
 * names below are typed out on purpose (not taken from POPUP_LISTS), so a
 * field wired to the wrong list fails here.
 */

import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react';
import type { Equipment } from '../../types';
import type { CustomerEquipmentRow, EquipmentRowStatus } from '../../services/customerEquipmentHistory';
import {
  buildInstrumentList,
  type CustomerInstrument,
  type InstrumentListItem,
} from '../../services/customerInstrumentList';
import {
  SUGGEST_LIST_FIELD,
  filterSuggestions,
  locationChoices,
  suggestionsFor,
} from '../../utils/instrumentFieldSuggest';
import { RegisterInstrumentModal } from '../customers/RegisterInstrumentModal';
import { InstrumentPickPopup } from '../InstrumentPickPopup';
import { CustomerInstrumentPage } from '../../pages/CustomerInstrumentPage';

const mockNavigate = vi.fn();
const mockLoad = vi.fn();
const mockSubscribe = vi.fn();
const mockFindByDossier = vi.fn();
const mockSave = vi.fn();
const mockGetCustomerByCode = vi.fn();
const mockParams = { customerCode: 'C1', serialKey: 'S1' };
const STABLE_JOBS = { jobs: [] as unknown[], loading: false, error: null };
const STABLE_AUTH = { currentUser: { uid: 'u1' }, isAdmin: false };

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useParams: () => mockParams,
  Link: ({ children }: { children: unknown }) => children,
}));

vi.mock('../../services/popupListService', () => ({
  loadPopupList: (...args: unknown[]) => mockLoad(...args),
}));

vi.mock('../../services/customerInstrumentService', () => ({
  subscribeToCustomerInstruments: (...args: unknown[]) => mockSubscribe(...args),
  findInstrumentByDossierKey: (...args: unknown[]) => mockFindByDossier(...args),
  saveCustomerInstrument: (...args: unknown[]) => mockSave(...args),
  addInstrumentPhoto: vi.fn(),
  deleteInstrumentPhoto: vi.fn(),
}));

vi.mock('../../services/customerInstrumentLogService', () => ({
  subscribeToInstrumentLogs: vi.fn(() => () => {}),
}));

vi.mock('../customers/InstrumentLogForm', () => ({ InstrumentLogForm: () => null }));

vi.mock('../../services/customerService', () => ({
  customerService: { getCustomerByCode: (...args: unknown[]) => mockGetCustomerByCode(...args) },
}));

vi.mock('../../hooks/useJobs', () => ({ useJobs: () => STABLE_JOBS }));

vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => STABLE_AUTH }));

/** Each list holds one "Alpha …" name, so typing "alpha" shows only that field's own list. */
const LISTS: Record<string, string[]> = {
  equipmentNameList: ['Alpha Machine', 'Universal Testing Machine'],
  manufacturerList: ['Alpha Mfg', 'Instron', 'MTS Instruments', 'Zwick'],
  modelList: ['3369', '5982', 'Alpha 100'],
  equipmentTypeList: ['Alpha Type', 'BT-2TXM'],
  softwareNameList: ['Alpha Soft', 'Bluehill'],
  softwareVersionList: ['3.1', 'Alpha 1.0'],
};

function listsFromMap() {
  mockLoad.mockImplementation(async (collection: string) =>
    (LISTS[collection] ?? []).map((name, i) => ({ id: `${collection}-${i}`, name }))
  );
}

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
    calibrationDate: '2026-06-01',
    dueDate: '2027-06-01',
    daysUntilDue: 200,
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

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const field = (label: string) => screen.getByLabelText(new RegExp(`^${escapeRe(label)}`)) as HTMLInputElement;
const optionNames = () => screen.queryAllByRole('option').map((o) => o.textContent);

/** Waits until every list has been asked for and answered. */
async function listsLoaded() {
  await waitFor(() => expect(mockLoad).toHaveBeenCalledTimes(6));
  await Promise.resolve();
}

function renderRegister(items: InstrumentListItem[] = []) {
  render(<RegisterInstrumentModal customerCode="C1" customerName="Customer One" items={items} onClose={vi.fn()} />);
}

beforeEach(() => {
  listsFromMap();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Phase 68G — suggestion helpers (pure)', () => {
  it('1 filterSuggestions: substring, case-insensitive, empty query → [], at most 25', () => {
    const names = ['Instron', 'MTS Instruments', 'Zwick'];
    expect(filterSuggestions(names, 'ins')).toEqual(['Instron', 'MTS Instruments']);
    expect(filterSuggestions(names, ' INS ')).toEqual(['Instron', 'MTS Instruments']);
    expect(filterSuggestions(names, '')).toEqual([]);
    expect(filterSuggestions(names, '   ')).toEqual([]);
    const many = Array.from({ length: 30 }, (_, i) => `Name ${i}`);
    expect(filterSuggestions(many, 'name')).toHaveLength(25);
    expect(filterSuggestions(many, 'name', 3)).toEqual(['Name 0', 'Name 1', 'Name 2']);
  });

  it('2 locationChoices: saved + job-only items, one per spelling ignoring case/spaces, empties dropped, sorted', () => {
    const display = (location: string) => ({ display: { location } }) as unknown as InstrumentListItem;
    expect(locationChoices([display('Store'), display('Lab 2'), display('lab 2 '), display('  '), display('')])).toEqual([
      'Lab 2',
      'Store',
    ]);

    // R40: a job-only instrument's Location is its newest job's.
    const { items } = buildInstrumentList(
      'C1',
      [
        row({ serialNumber: 'J1', machineLocation: 'Old Bay', calibrationDate: '2025-01-01' }),
        row({ serialNumber: 'J1', machineLocation: 'New Bay', calibrationDate: '2026-01-01' }),
        row({ serialNumber: 'J2', machineLocation: ' lab 2' }),
      ],
      [stored({ serialNumber: 'S2', serialKey: 'S2', location: 'Lab 2' }), stored({ id: 'b', serialNumber: 'S3', serialKey: 'S3', location: '' })]
    );
    const choices = locationChoices(items);
    expect(choices).toContain('New Bay');
    expect(choices).not.toContain('Old Bay');
    expect(choices.filter((c) => c.toLowerCase() === 'lab 2')).toHaveLength(1);
    expect(choices).toEqual([...choices].sort((a, b) => a.localeCompare(b)));
    expect(choices).toHaveLength(2);
  });

  it('3 Dossier No. / Serial No. / Asset Tag have no list; the six list fields read their own collection', () => {
    expect(SUGGEST_LIST_FIELD.dossierNo).toBeUndefined();
    expect(SUGGEST_LIST_FIELD.serialNumber).toBeUndefined();
    expect(SUGGEST_LIST_FIELD.assetTag).toBeUndefined();
    expect(SUGGEST_LIST_FIELD.location).toBeUndefined();
    expect(SUGGEST_LIST_FIELD).toEqual({
      name: 'equipmentNameList',
      manufacturer: 'manufacturerList',
      model: 'modelList',
      type: 'equipmentTypeList',
      softwareName: 'softwareNameList',
      softwareVersion: 'softwareVersionList',
    });
    const names = { manufacturer: ['Instron'], dossierNo: ['D-1'] };
    expect(suggestionsFor('manufacturer', names, ['Lab'])).toEqual(['Instron']);
    expect(suggestionsFor('location', names, ['Lab'])).toEqual(['Lab']);
    expect(suggestionsFor('dossierNo', names, ['Lab'])).toEqual([]);
    expect(suggestionsFor('serialNumber', names, ['Lab'])).toEqual([]);
    expect(suggestionsFor('assetTag', names, ['Lab'])).toEqual([]);
  });
});

describe('Phase 68G — customer page Register form', () => {
  it('4 Manufacturer "ins" → Instron offered; mousedown fills the box and closes the list', async () => {
    renderRegister();
    fireEvent.change(field('Manufacturer'), { target: { value: 'ins' } });
    const option = await screen.findByRole('option', { name: 'Instron' });
    expect(optionNames()).toEqual(['Instron', 'MTS Instruments']);
    fireEvent.mouseDown(within(option).getByRole('button'));
    expect(field('Manufacturer').value).toBe('Instron');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('5 Name, Model, Type, Software name, Software version each show their own list', async () => {
    renderRegister();
    await listsLoaded();
    const expected: [string, string][] = [
      ['Machine/Equipment Name', 'Alpha Machine'],
      ['Manufacturer', 'Alpha Mfg'],
      ['Model', 'Alpha 100'],
      ['Type', 'Alpha Type'],
      ['Software name', 'Alpha Soft'],
      ['Software version', 'Alpha 1.0'],
    ];
    for (const [label, name] of expected) {
      const input = field(label);
      fireEvent.change(input, { target: { value: 'alpha' } });
      expect(optionNames()).toEqual([name]);
      fireEvent.mouseDown(document.body);
      expect(screen.queryByRole('listbox')).toBeNull();
    }
  });

  it('5b Dossier No., Serial No., Asset Tag/ID show no pop-up', async () => {
    renderRegister(buildInstrumentList('C1', [], [stored({ location: 'alpha lab' })]).items);
    await listsLoaded();
    for (const label of ['Dossier No.', 'Serial No.', 'Asset Tag/ID']) {
      fireEvent.change(field(label), { target: { value: 'alpha' } });
      expect(screen.queryByRole('listbox')).toBeNull();
    }
  });

  it("6 Location \"lab\" shows this customer's Locations, including a job-only instrument's", async () => {
    const { items } = buildInstrumentList(
      'C1',
      [row({ serialNumber: 'J1', machineLocation: 'Lab North' }), row({ customerCode: 'C9', serialNumber: 'X', machineLocation: 'Lab Other' })],
      [stored({ serialNumber: 'S2', serialKey: 'S2', location: 'Lab 2' })]
    );
    renderRegister(items);
    fireEvent.change(field('Location'), { target: { value: 'lab' } });
    expect(optionNames()).toEqual(['Lab 2', 'Lab North']);
    fireEvent.mouseDown(within(screen.getByRole('option', { name: 'Lab North' })).getByRole('button'));
    expect(field('Location').value).toBe('Lab North');
    expect(mockLoad).not.toHaveBeenCalledWith('location');
  });

  it('7 text not in any list is saved exactly as typed (an offered match is not applied)', async () => {
    mockFindByDossier.mockResolvedValue(null);
    mockSave.mockResolvedValue('new-id');
    renderRegister();
    await listsLoaded();
    const typed = {
      name: 'My Own Machine',
      dossierNo: 'D-7',
      serialNumber: 'SN-7',
      manufacturer: 'Instr',
      model: 'Model Z',
      location: 'Room 9',
    };
    fireEvent.change(field('Machine/Equipment Name'), { target: { value: typed.name } });
    fireEvent.change(field('Dossier No.'), { target: { value: typed.dossierNo } });
    fireEvent.change(field('Serial No.'), { target: { value: typed.serialNumber } });
    fireEvent.change(field('Manufacturer'), { target: { value: typed.manufacturer } });
    expect(optionNames()).toEqual(['Instron', 'MTS Instruments']);
    fireEvent.change(field('Model'), { target: { value: typed.model } });
    fireEvent.change(field('Location'), { target: { value: typed.location } });
    fireEvent.click(screen.getByRole('button', { name: 'Save instrument' }));
    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
    expect(mockSave).toHaveBeenCalledWith(
      { ...typed, assetTag: '', type: '', softwareName: '', softwareVersion: '', customerCode: 'C1' },
      null
    );
  });

  it('8 a list that cannot be read → no option, no message, typing and saving still work', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockLoad.mockImplementation((collection: string) => {
      if (collection === 'modelList') throw new Error('missing export'); // thrown, not rejected
      return Promise.reject(new Error('permission-denied'));
    });
    mockFindByDossier.mockResolvedValue(null);
    mockSave.mockResolvedValue('new-id');
    renderRegister();
    await waitFor(() => expect(errorSpy).toHaveBeenCalledTimes(6));
    fireEvent.change(field('Manufacturer'), { target: { value: 'ins' } });
    fireEvent.change(field('Model'), { target: { value: '59' } });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    for (const [label, value] of [
      ['Machine/Equipment Name', 'N'],
      ['Dossier No.', 'D-8'],
      ['Serial No.', 'S-8'],
      ['Location', 'L'],
    ]) {
      fireEvent.change(field(label), { target: { value } });
    }
    fireEvent.click(screen.getByRole('button', { name: 'Save instrument' }));
    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
    expect(mockSave.mock.calls[0][0]).toMatchObject({ manufacturer: 'ins', model: '59' });
    errorSpy.mockRestore();
  });

  it('10 still exactly 10 textbox roles, also with a list open', async () => {
    renderRegister();
    expect(screen.getAllByRole('textbox')).toHaveLength(10);
    fireEvent.change(field('Manufacturer'), { target: { value: 'ins' } });
    await screen.findByRole('option', { name: 'Instron' });
    expect(screen.getAllByRole('textbox')).toHaveLength(10);
  });
});

describe('Phase 68G — Job form "+ Register new instrument"', () => {
  const jobRow = { serialNumber: '', assetTag: '', manufacturer: '', model: '', machineLocation: '' } as unknown as Equipment;

  it('9 lists load only when the register form opens; Model pop-up shows and picks', async () => {
    const { items } = buildInstrumentList('C1', [], [stored({ location: 'Bay 3' })]);
    render(
      <InstrumentPickPopup
        itemNumber={1}
        customerCode="C1"
        items={items}
        loading={false}
        error=""
        canRegister
        row={jobRow}
        onPick={vi.fn()}
        onClose={vi.fn()}
      />
    );
    // The pick search box is not a pop-up, and nothing is loaded for it.
    fireEvent.change(screen.getByPlaceholderText('Name or Serial No.'), { target: { value: '59' } });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(mockLoad).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '+ Register new instrument' }));
    fireEvent.change(field('Model'), { target: { value: '59' } });
    const option = await screen.findByRole('option', { name: '5982' });
    fireEvent.mouseDown(within(option).getByRole('button'));
    expect(field('Model').value).toBe('5982');
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.change(field('Location'), { target: { value: 'bay' } });
    expect(optionNames()).toEqual(['Bay 3']);
  });
});

describe('Phase 68G — instrument page Edit', () => {
  it('11 lists load on Edit; Location offers the customer\'s other instruments; Serial No. has no pop-up', async () => {
    mockGetCustomerByCode.mockResolvedValue({ id: 'C1', customerCode: 'C1', name: 'Customer One' });
    mockSubscribe.mockImplementation((_code: string, cb: (list: CustomerInstrument[]) => void) => {
      cb([
        stored({ id: 'a', serialNumber: 'S1', serialKey: 'S1', location: 'Lab 1' }),
        stored({ id: 'b', serialNumber: 'S2', serialKey: 'S2', location: 'Store Room' }),
      ]);
      return () => {};
    });
    render(<CustomerInstrumentPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    expect(field('Location').value).toBe('Lab 1');
    await listsLoaded();

    fireEvent.change(field('Location'), { target: { value: 'store' } });
    expect(optionNames()).toEqual(['Store Room']);
    fireEvent.mouseDown(within(screen.getByRole('option', { name: 'Store Room' })).getByRole('button'));
    expect(field('Location').value).toBe('Store Room');

    fireEvent.change(field('Manufacturer'), { target: { value: 'zw' } });
    expect(optionNames()).toEqual(['Zwick']);

    const serial = field('Serial No.');
    expect(serial.disabled).toBe(true);
    expect(serial.readOnly).toBe(true);
    fireEvent.focus(serial);
    expect(screen.queryAllByRole('listbox')).toHaveLength(1); // only the Manufacturer list, still open
  });

  it('11b no list is loaded before Edit', async () => {
    mockGetCustomerByCode.mockResolvedValue({ id: 'C1', customerCode: 'C1', name: 'Customer One' });
    mockSubscribe.mockImplementation((_code: string, cb: (list: CustomerInstrument[]) => void) => {
      cb([stored({ id: 'a', serialNumber: 'S1', serialKey: 'S1' })]);
      return () => {};
    });
    render(<CustomerInstrumentPage />);
    await screen.findByRole('button', { name: 'Edit' });
    expect(mockLoad).not.toHaveBeenCalled();
  });
});
