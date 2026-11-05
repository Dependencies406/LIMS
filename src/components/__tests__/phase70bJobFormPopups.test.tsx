/** @vitest-environment jsdom */
/**
 * Phase 70B — pop-ups in the Job form for Unit, Accessories, Location (Card and
 * Table view), Contact Person, Email, SoC requirements and Decision rule
 * (rulings R2, R4–R6, R12–R15; R16 withdrawn).
 *
 * Pure helpers (jobFieldSuggest.ts) first, then the JobModal wiring. JobModal
 * mocks copied from InstrumentPickPopup.test.tsx; this file also mocks
 * popupListService (per collection, literal names) and gives runTransaction a
 * working fake so a save can be checked.
 */

import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react';
import type { Customer, Equipment, Job } from '../../types';
import type { CustomerInstrument, InstrumentFields } from '../../services/customerInstrumentList';
import {
  contactChoices,
  emailChoices,
  emailForContact,
  lastPartQuery,
  replaceLastPart,
} from '../../utils/jobFieldSuggest';

const m = vi.hoisted(() => ({
  useAuth: vi.fn(),
  getAllJobs: vi.fn(),
  subscribe: vi.fn(),
  loadPopupList: vi.fn(),
  txUpdate: vi.fn(),
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
}));

vi.mock('../../services/firebase', () => ({
  db: {},
  doc: vi.fn(() => ({})),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  getDoc: vi.fn(async () => ({ exists: () => false, data: () => ({}) })),
  serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
  deleteField: vi.fn(() => 'DELETE_FIELD'),
  runTransaction: vi.fn(async (_db: unknown, fn: (tx: unknown) => Promise<unknown>) =>
    fn({
      get: async () => ({ exists: () => true, data: () => ({}) }),
      update: (...args: unknown[]) => m.txUpdate(...args),
    })
  ),
}));

vi.mock('../../services/popupListService', () => ({
  loadPopupList: (...args: unknown[]) => m.loadPopupList(...args),
}));

vi.mock('../../services/customerInstrumentService', () => ({
  subscribeToCustomerInstruments: (...args: unknown[]) => m.subscribe(...args),
  findInstrumentByDossierKey: vi.fn(),
  saveCustomerInstrument: vi.fn(),
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => m.useAuth(),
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
  jobService: { deleteJob: vi.fn(), getAllJobs: (...args: unknown[]) => m.getAllJobs(...args) },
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
    customerContact: '',
    equipment: [],
    createdAt: new Date('2026-01-01T08:00:00Z'),
    updatedAt: new Date('2026-01-01T08:00:00Z'),
    createdBy: 'u1',
    ...over,
  };
}

function customer(over: Partial<Customer>): Customer {
  return {
    id: 'c',
    customerCode: 'C1',
    name: 'Acme',
    contact: '',
    address: '',
    createdAt: new Date('2025-01-01T00:00:00Z'),
    updatedAt: new Date('2025-01-01T00:00:00Z'),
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
  const f = fields({ name: 'UTM', dossierNo: 'D-1', serialNumber: 'SN-REG', location: 'Lab North', ...over });
  return {
    id: 'doc-1',
    customerCode: 'C1',
    serialKey: f.serialNumber.trim().toUpperCase(),
    dossierKey: f.dossierNo.trim().toUpperCase(),
    ...f,
    ...over,
  };
}

const CUSTOMERS: Customer[] = [
  customer({ id: 'c1', customerCode: 'C1', name: 'Acme', contact: 'Somying', email: 'acme@acme.test' }),
  customer({ id: 'c2', customerCode: 'C2', name: 'Beta', contact: 'Somjit', email: 'beta@beta.test' }),
];

// Not in date order on purpose: emailForContact must pick the NEWEST matching job.
const JOBS: Job[] = [
  jobOf({
    id: 'jA',
    customerContact: 'Somsak',
    customerEmail: 'somsak@old.test',
    createdAt: new Date('2025-01-01T08:00:00Z'),
    equipment: [eq({ id: 'ja1', name: 'Force', serialNumber: 'SN-J', machineLocation: 'Lab West', calibrationDate: '2025-01-05' })],
  }),
  jobOf({
    id: 'jB',
    customerContact: ' somsak ',
    customerEmail: 'somsak@new.test',
    createdAt: new Date('2026-03-01T08:00:00Z'),
  }),
  jobOf({
    id: 'jD',
    customerContact: 'Somsak',
    customerEmail: 'Somsak@Old.test ',
    createdAt: new Date('2024-06-01T08:00:00Z'),
  }),
  jobOf({ id: 'jC', customerContact: 'Somsri', customerEmail: '', createdAt: new Date('2026-05-01T08:00:00Z') }),
  jobOf({
    id: 'jOther',
    customerCode: 'C2',
    customerContact: 'Somchai Other',
    customerEmail: 'other@other.test',
    equipment: [eq({ id: 'o1', name: 'Force', serialNumber: 'SN-O', machineLocation: 'Lab Other', calibrationDate: '2026-01-01' })],
  }),
  jobOf({ id: 'jNoCode', customerCode: '', customerContact: 'Somboon', customerEmail: 'nocode@x.test' }),
];

const LISTS: Record<string, string[]> = {
  unitList: ['kN', 'N', 'mm'],
  accessoriesList: ['Adapter', 'Cable 5 m', 'Load cell 10 kN'],
  socRequirementList: ['ISO 7500-1 Class 1', 'Class 0.5\nall points'],
  decisionRuleList: ['Simple acceptance', 'Guard band w = U'],
};

// ─── 1–3 Pure helpers ────────────────────────────────────────────────────────

describe('jobFieldSuggest (Phase 70B)', () => {
  it("1 contactChoices / emailChoices: this customer's record + jobs only; trimmed, one per spelling, A–Z", () => {
    expect(contactChoices('C1', CUSTOMERS, JOBS)).toEqual(['Somsak', 'Somsri', 'Somying']);
    expect(emailChoices('C1', CUSTOMERS, JOBS)).toEqual(['acme@acme.test', 'somsak@new.test', 'somsak@old.test']);
    // Another customer's values are never offered.
    expect(contactChoices('C2', CUSTOMERS, JOBS)).toEqual(['Somchai Other', 'Somjit']);
    expect(emailChoices('C2', CUSTOMERS, JOBS)).toEqual(['beta@beta.test', 'other@other.test']);
    // Jobs saved without a customer code are never used, and no code → nothing.
    expect(contactChoices('', CUSTOMERS, JOBS)).toEqual([]);
    expect(emailChoices('  ', CUSTOMERS, JOBS)).toEqual([]);
    expect(contactChoices('C9', CUSTOMERS, JOBS)).toEqual([]);
  });

  it('2 emailForContact: newest matching job with an email, else the record when its contact matches, else ""', () => {
    expect(emailForContact(' SOMSAK ', 'C1', CUSTOMERS, JOBS)).toBe('somsak@new.test');
    // Somsri's only job has no email, and the record's contact is someone else.
    expect(emailForContact('Somsri', 'C1', CUSTOMERS, JOBS)).toBe('');
    expect(emailForContact('somying', 'C1', CUSTOMERS, JOBS)).toBe('acme@acme.test');
    // Another customer's contact (record or job) gives nothing for C1.
    expect(emailForContact('Somjit', 'C1', CUSTOMERS, JOBS)).toBe('');
    expect(emailForContact('Somchai Other', 'C1', CUSTOMERS, JOBS)).toBe('');
    expect(emailForContact('Somboon', '', CUSTOMERS, JOBS)).toBe('');
    expect(emailForContact('', 'C1', CUSTOMERS, JOBS)).toBe('');
  });

  it('3 lastPartQuery / replaceLastPart: only the text after the last comma; one line', () => {
    expect(lastPartQuery('')).toBe('');
    expect(lastPartQuery(' Cab ')).toBe('Cab');
    expect(lastPartQuery('Load cell 10 kN, Cab')).toBe('Cab');
    expect(lastPartQuery('Load cell 10 kN, ')).toBe('');
    expect(lastPartQuery('A, B,  c ')).toBe('c');

    expect(replaceLastPart('', 'Cable 5 m')).toBe('Cable 5 m');
    expect(replaceLastPart('Cab', 'Cable 5 m')).toBe('Cable 5 m');
    expect(replaceLastPart('Load cell 10 kN, Cab', 'Cable 5 m')).toBe('Load cell 10 kN, Cable 5 m');
    expect(replaceLastPart('Load cell 10 kN, ', 'Cable 5 m')).toBe('Load cell 10 kN, Cable 5 m');
    expect(replaceLastPart('Load cell 10 kN,Cab', 'Cable 5 m')).toBe('Load cell 10 kN, Cable 5 m');
    // Text before the last comma is never changed (even an old line break).
    expect(replaceLastPart('Load cell\n10 kN, Cab', 'Cable 5 m')).toBe('Load cell\n10 kN, Cable 5 m');
    // A pick never inserts a line break.
    const joined = replaceLastPart('A, B, Cab', 'Cable\n5 m');
    expect(joined).toBe('A, B, Cable 5 m');
    expect(joined).not.toMatch(/[\r\n]/);
  });
});

// ─── 4–11 JobModal wiring ────────────────────────────────────────────────────

const SOC_PLACEHOLDER = 'Enter specific requirements or specifications for the statement of conformity';
const DECISION_PLACEHOLDER = 'Enter decision rule (acceptance criteria, guard band, confidence level, etc.)';

function openJob(over: Partial<Job> = {}): Job {
  return jobOf({
    id: 'open',
    jobId: 'JOB-OPEN',
    status: 'In Progress',
    customerContact: '',
    customerEmail: '',
    equipment: [eq({ id: 'row-1', name: 'Force' })],
    createdAt: new Date('2026-10-01T08:00:00Z'),
    ...over,
  });
}

function renderJob(job: Job | null, customers: Customer[] = CUSTOMERS) {
  render(<JobModal job={job} customers={customers} onClose={() => {}} onSuccess={() => {}} />);
}

const goToTab = (name: RegExp) => fireEvent.click(screen.getByRole('tab', { name }));
const goToItems = () => goToTab(/Items/i);
const toTable = () => fireEvent.click(screen.getByTitle('Table view — review all at once'));
const box = (placeholder: string) => screen.getByPlaceholderText(placeholder) as HTMLInputElement;
/** Table view: the Resolution column also uses "—"; the Unit column is the second. */
const tableUnit = () => screen.getAllByPlaceholderText('—')[1] as HTMLInputElement;
/** Options of the pop-up that belongs to this box. */
const optionsOf = (el: HTMLElement) => within(el.parentElement!).queryAllByRole('option');
const optionTexts = (el: HTMLElement) => optionsOf(el).map((o) => o.textContent);
const pick = (el: HTMLElement, text: string) => {
  const option = optionsOf(el).find((o) => o.textContent === text);
  if (!option) throw new Error(`No option "${text}" in [${optionTexts(el).join(' | ')}]`);
  fireEvent.mouseDown(within(option).getByRole('button'));
};
const type = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } });

const listsLoaded = () =>
  waitFor(() => expect(m.loadPopupList.mock.calls.map((c) => c[0]).sort()).toEqual(
    ['accessoriesList', 'decisionRuleList', 'socRequirementList', 'unitList']
  ));

describe('JobModal — Phase 70B pop-ups', () => {
  beforeEach(() => {
    m.getAllJobs.mockReset();
    m.getAllJobs.mockResolvedValue(JOBS);
    m.subscribe.mockReset();
    m.subscribe.mockImplementation((_code: string, cb: (list: CustomerInstrument[]) => void) => {
      cb([
        stored(),
        stored({ id: 'doc-2', customerCode: 'C2', serialNumber: 'SN-C2', dossierNo: 'D-2', location: 'Lab Other Register' }),
      ]);
      return () => {};
    });
    m.loadPopupList.mockReset();
    m.loadPopupList.mockImplementation(async (collectionName: string) =>
      (LISTS[collectionName] ?? []).map((name, i) => ({ id: `${collectionName}-${i}`, name }))
    );
    m.txUpdate.mockReset();
    m.useAuth.mockReturnValue({ currentUser: { uid: 'u1', role: 'Admin' }, isAdmin: true, loading: false });
  });

  it('4 Card Unit "k" → kN from the Unit list; picking fills the box', async () => {
    renderJob(openJob());
    goToItems();
    await listsLoaded();
    const unit = box('Unit');
    type(unit, 'k');
    await waitFor(() => expect(optionTexts(unit)).toEqual(['kN']));
    pick(unit, 'kN');
    expect(unit.value).toBe('kN');
    expect(optionsOf(unit)).toHaveLength(0);
  });

  it('4b Table Unit "k" → kN; picking fills the box', async () => {
    renderJob(openJob());
    goToItems();
    toTable();
    await listsLoaded();
    const unit = tableUnit();
    type(unit, 'k');
    await waitFor(() => expect(optionTexts(unit)).toEqual(['kN']));
    pick(unit, 'kN');
    expect(tableUnit().value).toBe('kN');
  });

  it('5 Card Accessories matches after the last comma; pick replaces that part, one line; still a 2-row textarea', async () => {
    renderJob(openJob());
    goToItems();
    await listsLoaded();
    const acc = box('Accessories');
    expect(acc.tagName).toBe('TEXTAREA');
    expect(acc.getAttribute('rows')).toBe('2');
    type(acc, 'Load cell 10 kN, Cab');
    await waitFor(() => expect(optionTexts(acc)).toEqual(['Cable 5 m']));
    pick(acc, 'Cable 5 m');
    expect(acc.value).toBe('Load cell 10 kN, Cable 5 m');
  });

  it('5b Table Accessories is still a single-line input; same comma rule', async () => {
    renderJob(openJob());
    goToItems();
    toTable();
    await listsLoaded();
    const acc = box('Accessories');
    expect(acc.tagName).toBe('INPUT');
    expect(acc.type).toBe('text');
    type(acc, 'Load cell 10 kN, Cab');
    await waitFor(() => expect(optionTexts(acc)).toEqual(['Cable 5 m']));
    pick(acc, 'Cable 5 m');
    expect(box('Accessories').value).toBe('Load cell 10 kN, Cable 5 m');
  });

  it("6 Card Location: register read only after focus; offers this customer's stored and job-only Locations", async () => {
    renderJob(openJob());
    goToItems();
    await waitFor(() => expect(m.getAllJobs).toHaveBeenCalledTimes(1));
    await listsLoaded();
    expect(m.subscribe).not.toHaveBeenCalled();
    const loc = box('Location');
    fireEvent.focus(loc);
    await waitFor(() => expect(m.subscribe).toHaveBeenCalledWith('C1', expect.any(Function), expect.any(Function)));
    type(loc, 'lab');
    await waitFor(() => expect(optionTexts(loc)).toEqual(['Lab North', 'Lab West']));
    pick(loc, 'Lab West');
    expect(loc.value).toBe('Lab West');
  });

  it('6b Table Location: same list after focus; another customer\'s Location never offered', async () => {
    renderJob(openJob());
    goToItems();
    toTable();
    await waitFor(() => expect(m.getAllJobs).toHaveBeenCalledTimes(1));
    expect(m.subscribe).not.toHaveBeenCalled();
    const loc = box('Location');
    fireEvent.focus(loc);
    await waitFor(() => expect(m.subscribe).toHaveBeenCalledTimes(1));
    type(loc, 'lab');
    await waitFor(() => expect(optionTexts(loc)).toEqual(['Lab North', 'Lab West']));
    expect(optionTexts(loc)).not.toContain('Lab Other');
    expect(optionTexts(loc)).not.toContain('Lab Other Register');
    pick(loc, 'Lab North');
    expect(box('Location').value).toBe('Lab North');
  });

  it('7 SoC requirements: focus on the empty box → whole list (line break kept); type filters; pick replaces', async () => {
    renderJob(openJob({ serviceInformation: { serviceRequested: 'Calibration', statementOfConformity: 'Required' } as any }));
    goToTab(/Service/i);
    await listsLoaded();
    const soc = box(SOC_PLACEHOLDER);
    expect(soc.tagName).toBe('TEXTAREA');
    fireEvent.focus(soc);
    await waitFor(() => expect(optionTexts(soc)).toEqual(['ISO 7500-1 Class 1', 'Class 0.5\nall points']));
    const multi = optionsOf(soc)[1].querySelector('button')!;
    expect(multi.className).toContain('whitespace-pre-line');
    type(soc, 'iso');
    expect(optionTexts(soc)).toEqual(['ISO 7500-1 Class 1']);
    pick(soc, 'ISO 7500-1 Class 1');
    expect(soc.value).toBe('ISO 7500-1 Class 1');
    // Cleared again → whole list again; a multi-line entry fills in with its line break.
    type(soc, '');
    await waitFor(() => expect(optionsOf(soc)).toHaveLength(2));
    pick(soc, 'Class 0.5\nall points');
    expect(soc.value).toBe('Class 0.5\nall points');
  });

  it('7b Decision rule: same behaviour with its own list', async () => {
    renderJob(openJob({ serviceInformation: { serviceRequested: 'Calibration', statementOfConformity: 'Required' } as any }));
    goToTab(/Service/i);
    await listsLoaded();
    const rule = box(DECISION_PLACEHOLDER);
    expect(rule.tagName).toBe('TEXTAREA');
    fireEvent.focus(rule);
    await waitFor(() => expect(optionTexts(rule)).toEqual(['Simple acceptance', 'Guard band w = U']));
    type(rule, 'guard');
    expect(optionTexts(rule)).toEqual(['Guard band w = U']);
    pick(rule, 'Guard band w = U');
    expect(rule.value).toBe('Guard band w = U');
  });

  it("8 Contact Person \"so\" → this customer's contacts; pick with Email empty fills Email from that job", async () => {
    renderJob(openJob());
    goToTab(/Customer/i);
    await waitFor(() => expect(m.getAllJobs).toHaveBeenCalledTimes(1));
    const contact = box('Enter contact person name');
    expect(contact.required).toBe(true);
    type(contact, 'so');
    await waitFor(() => expect(optionTexts(contact)).toEqual(['Somsak', 'Somsri', 'Somying']));
    pick(contact, 'Somsak');
    expect(contact.value).toBe('Somsak');
    expect(box('Email address').value).toBe('somsak@new.test');
  });

  it('8b picking a contact with Email already typed leaves Email unchanged; Email offers only this customer\'s', async () => {
    renderJob(openJob());
    goToTab(/Customer/i);
    await waitFor(() => expect(m.getAllJobs).toHaveBeenCalledTimes(1));
    const email = box('Email address');
    expect(email.type).toBe('email');
    type(email, 'b');
    await waitFor(() => expect(optionTexts(email)).toEqual([]));
    type(email, 'acme');
    await waitFor(() => expect(optionTexts(email)).toEqual(['acme@acme.test']));
    type(email, 'typed@x.test');
    const contact = box('Enter contact person name');
    type(contact, 'so');
    await waitFor(() => expect(optionTexts(contact)).toContain('Somsak'));
    pick(contact, 'Somsak');
    expect(contact.value).toBe('Somsak');
    expect(box('Email address').value).toBe('typed@x.test');
  });

  it('9 no customer code → no Contact, Email or Location pop-up', async () => {
    renderJob(null);
    goToTab(/Customer/i);
    const contact = box('Enter contact person name');
    type(contact, 'so');
    const email = box('Email address');
    type(email, 'a');
    goToItems();
    await listsLoaded();
    const loc = box('Location');
    fireEvent.focus(loc);
    type(loc, 'lab');
    // Lists are loaded, so a pop-up would have shown by now.
    const unit = box('Unit');
    type(unit, 'k');
    await waitFor(() => expect(optionTexts(unit)).toEqual(['kN']));
    expect(optionsOf(loc)).toHaveLength(0);
    expect(m.subscribe).not.toHaveBeenCalled();
    expect(m.getAllJobs).not.toHaveBeenCalled();
    goToTab(/Customer/i);
    expect(optionsOf(box('Enter contact person name'))).toHaveLength(0);
    expect(optionsOf(box('Email address'))).toHaveLength(0);
  });

  it('10 values in no list are saved exactly as typed', async () => {
    renderJob(openJob({ serviceInformation: { serviceRequested: 'Calibration', statementOfConformity: 'Required' } as any }));
    goToTab(/Customer/i);
    await waitFor(() => expect(m.getAllJobs).toHaveBeenCalledTimes(1));
    await listsLoaded();
    type(box('Enter contact person name'), 'Typed Person');
    type(box('Email address'), 'typed@x.test');
    goToTab(/Service/i);
    type(box(SOC_PLACEHOLDER), 'Own requirement');
    type(box(DECISION_PLACEHOLDER), 'Own rule');
    goToItems();
    type(box('Unit'), 'Bespoke unit');
    type(box('Accessories'), 'Load cell 10 kN, Odd part');
    type(box('Location'), 'Nowhere');
    fireEvent.click(screen.getByTitle('Update Job'));
    await waitFor(() => expect(m.txUpdate).toHaveBeenCalledTimes(1));
    const written = m.txUpdate.mock.calls[0][1] as any;
    expect(written.customerContact).toBe('Typed Person');
    expect(written.customerEmail).toBe('typed@x.test');
    expect(written.serviceInformation.statementOfConformityRequirements).toBe('Own requirement');
    expect(written.serviceInformation.decisionRule).toBe('Own rule');
    expect(written.equipment[0].unit).toBe('Bespoke unit');
    expect(written.equipment[0].accessories).toBe('Load cell 10 kN, Odd part');
    expect(written.equipment[0].machineLocation).toBe('Nowhere');
  });

  it('11 every list fails to load → no list, no alert, the job still saves', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    m.loadPopupList.mockReset();
    m.loadPopupList.mockRejectedValue(new Error('permission-denied'));
    renderJob(openJob({ customerContact: 'Somsak' }));
    goToItems();
    await waitFor(() => expect(m.loadPopupList).toHaveBeenCalledTimes(4));
    await waitFor(() => expect(error).toHaveBeenCalled());
    const unit = box('Unit');
    type(unit, 'k');
    const acc = box('Accessories');
    type(acc, 'Cab');
    expect(optionsOf(unit)).toHaveLength(0);
    expect(optionsOf(acc)).toHaveLength(0);
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByTitle('Update Job'));
    await waitFor(() => expect(m.txUpdate).toHaveBeenCalledTimes(1));
    expect((m.txUpdate.mock.calls[0][1] as any).equipment[0].unit).toBe('k');
  });
});
