/** @vitest-environment jsdom */
/**
 * Phase 77 — the work note page, through the REAL App routes, Layout and
 * BrowserRouter: Add opens its own page (not inline), logs/new is not the Details
 * page, two-step save, Edit keeps the first loaded value, and the leave warning
 * (no dialog when nothing was typed; menu / Sign out ask when something was).
 *
 * Every other page of the app is replaced by a stub; services are mocked.
 */

import React from 'react';
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, act, within } from '@testing-library/react';
import { serialKeyOf } from '../../services/customerEquipmentHistory';
import type { LogEntry } from '../../services/customerInstrumentLog';

// ── Contexts and app shell ───────────────────────────────────────────────────
const mockLogout = vi.fn();
const AUTH = {
  currentUser: { uid: 'u1', email: 'tech@example.com', firstName: 'Somchai', lastName: 'Tech', role: 'staff' },
  loading: false,
  isAdmin: false,
  logout: (...args: unknown[]) => mockLogout(...args),
};
vi.mock('../../contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => AUTH,
}));
vi.mock('../../contexts/PermissionContext', () => ({
  PermissionProvider: ({ children }: { children: React.ReactNode }) => children,
  usePermissions: () => ({ can: () => false }),
}));
vi.mock('../../contexts/PdfSettingsContext', () => ({
  PdfSettingsProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('../../contexts/CompanyInfoContext', () => ({
  CompanyInfoProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('../../components/NotificationBell', () => ({ NotificationBell: () => null }));

// ── Every other page: a stub ─────────────────────────────────────────────────
const { stub } = await vi.hoisted(async () => {
  const { createElement } = await import('react');
  return { stub: (name: string) => () => createElement('h1', null, name) };
});
vi.mock('../../components/LoginPage', () => ({ LoginPage: stub('Login page') }));
vi.mock('../PublicServiceRequestPage', () => ({ PublicServiceRequestPage: stub('Public page') }));
vi.mock('../JobsPage', () => ({ JobsPage: stub('Jobs page') }));
vi.mock('../JobDetailPage', () => ({ default: stub('Job detail page') }));
vi.mock('../CustomersPage', () => ({ CustomersPage: stub('Customers page') }));
vi.mock('../CustomerDetailPage', () => ({ CustomerDetailPage: stub('Customer detail page') }));
vi.mock('../CustomerFollowUpPage', () => ({ CustomerFollowUpPage: stub('Follow-up page') }));
vi.mock('../PendingJobsPage', () => ({ PendingJobsPage: stub('Pending page') }));
vi.mock('../StaffPage', () => ({ StaffPage: stub('Staff page') }));
vi.mock('../StaffPerformanceDashboard', () => ({ StaffPerformanceDashboard: stub('Staff performance page') }));
vi.mock('../DocumentIndexPage', () => ({ DocumentIndexPage: stub('Documents page') }));
vi.mock('../RecycleBinPage', () => ({ RecycleBinPage: stub('Recycle bin page') }));
vi.mock('../SettingsPage', () => ({ SettingsPage: stub('Settings page') }));
vi.mock('../RecorderTemplatesListPage', () => ({ RecorderTemplatesListPage: stub('Templates page') }));
vi.mock('../RecorderTemplateBuilderPage', () => ({ RecorderTemplateBuilderPage: stub('Builder page') }));
vi.mock('../VoidedRecordsPage', () => ({ VoidedRecordsPage: stub('Voided page') }));
vi.mock('../RecordEntryPage', () => ({ default: stub('Record page') }));
vi.mock('../equipment/EquipmentDashboardPage', () => ({ EquipmentDashboardPage: stub('Equipment page') }));
vi.mock('../equipment/RegistrationWizardPage', () => ({ RegistrationWizardPage: stub('Wizard page') }));
vi.mock('../equipment/EquipmentDetailPage', () => ({ EquipmentDetailPage: stub('Equipment detail page') }));
vi.mock('../equipment/UsageLogNewPage', () => ({ UsageLogNewPage: stub('Usage new page') }));
vi.mock('../equipment/UsageLogHistoryPage', () => ({ UsageLogHistoryPage: stub('Usage history page') }));
vi.mock('../equipment/CalibrationPlanPage', () => ({ CalibrationPlanPage: stub('Plan page') }));
vi.mock('../equipment/RetirementPage', () => ({ RetirementPage: stub('Retire page') }));

// ── Services used by the instrument, work note and Details pages ─────────────
const SERIAL_KEY = serialKeyOf('S1');
const INSTRUMENT = {
  id: 'inst1',
  customerCode: 'C1',
  serialNumber: 'S1',
  serialKey: SERIAL_KEY,
  dossierKey: 'D1',
  name: 'UTM 100 kN',
  dossierNo: 'D1',
  assetTag: '',
  manufacturer: 'Instron',
  model: '5982',
  equipmentType: '',
  softwareName: '',
  softwareVersion: '',
  location: '',
};
const mockGetCustomerByCode = vi.fn();
vi.mock('../../services/customerService', () => ({
  customerService: { getCustomerByCode: (...args: unknown[]) => mockGetCustomerByCode(...args) },
}));
vi.mock('../../services/customerInstrumentService', () => ({
  subscribeToCustomerInstruments: (_code: string, cb: (list: unknown[]) => void) => {
    cb([INSTRUMENT]);
    return () => {};
  },
  findInstrumentByDossierKey: vi.fn(),
  saveCustomerInstrument: vi.fn(),
  addInstrumentPhoto: vi.fn(),
  deleteInstrumentPhoto: vi.fn(),
}));

const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockAddAttachment = vi.fn();
const mockSubscribeLog = vi.fn();
let logCallbacks: ((entry: LogEntry | null) => void)[] = [];
let currentEntry: LogEntry | null = null;
vi.mock('../../services/customerInstrumentLogService', () => ({
  subscribeToInstrumentLogs: (_id: string, cb: (list: unknown[]) => void) => {
    cb([]);
    return () => {};
  },
  subscribeToInstrumentLog: (...args: unknown[]) => mockSubscribeLog(...args),
  createInstrumentLog: (...args: unknown[]) => mockCreate(...args),
  updateInstrumentLog: (...args: unknown[]) => mockUpdate(...args),
  addLogAttachment: (...args: unknown[]) => mockAddAttachment(...args),
  deleteInstrumentLog: vi.fn(),
  deleteLogAttachment: vi.fn(),
}));
vi.mock('../../services/popupListService', () => ({ loadPopupList: vi.fn(async () => []) }));
vi.mock('../../hooks/useJobs', () => ({ useJobs: () => ({ jobs: [], loading: false, error: null }) }));
vi.mock('../../hooks/useUsers', () => ({ useUsers: () => ({ users: [], loading: false }) }));

import App from '../../App';

const INSTRUMENT_PATH = `/customers/C1/instruments/${encodeURIComponent(SERIAL_KEY)}`;

const ENTRY: LogEntry = {
  id: 'log1',
  instrumentId: 'inst1',
  customerCode: 'C1',
  date: '2026-11-01',
  kind: 'repair',
  otherLabel: '',
  description: 'Old text',
  performedBy: 'First Person',
  referenceNo: 'SR-1',
  workStatus: 'done',
  attachments: [],
  revisions: [],
  createdAt: null,
  createdBy: 'u1',
  updatedAt: null,
  updatedBy: 'u1',
};

function startAt(path: string) {
  window.history.replaceState(null, '', path);
  render(<App />);
}

const description = () => document.querySelector('textarea') as HTMLTextAreaElement;
const typeIn = (el: Element, value: string) => fireEvent.change(el, { target: { value } });
// 81D: after a browser Back the whole App renders again; under the full suite's load that took longer than Testing
// Library's 1 s default (79C, 80H, 80J3 runs). What is checked is unchanged; only the wait is longer.
const AFTER_BACK = { timeout: 5000 };

beforeEach(() => {
  mockGetCustomerByCode.mockResolvedValue({ id: 'C1', customerCode: 'C1', name: 'Acme Lab' });
  mockCreate.mockReset().mockResolvedValue('log-new');
  mockUpdate.mockReset().mockResolvedValue(true);
  mockAddAttachment.mockReset();
  mockLogout.mockReset().mockResolvedValue(undefined);
  logCallbacks = [];
  currentEntry = ENTRY;
  mockSubscribeLog.mockReset().mockImplementation((_id: string, cb: (entry: LogEntry | null) => void) => {
    logCallbacks.push(cb);
    cb(currentEntry);
    return () => {};
  });
});

afterEach(async () => {
  cleanup();
  await new Promise((r) => setTimeout(r, 20));
});

describe('Phase 77 work note page', () => {
  it('Add work entry opens the work note page (not inline on the instrument page)', async () => {
    startAt(INSTRUMENT_PATH);
    fireEvent.click(await screen.findByRole('button', { name: 'Add work entry' }));
    await screen.findByText('Work note');
    expect(window.location.pathname).toBe(`${INSTRUMENT_PATH}/logs/new`);
    expect(screen.getByText('New work entry')).toBeTruthy();
    // the instrument page (History, photos) is gone
    expect(screen.queryByText('History')).toBeNull();
    expect(screen.queryByText('Photos')).toBeNull();
    // the printed block
    expect(screen.getByText('Acme Lab')).toBeTruthy();
    expect(screen.getByText('UTM 100 kN')).toBeTruthy();
    expect(screen.getByText('S1')).toBeTruthy();
    expect(screen.getByText('Somchai Tech')).toBeTruthy();
    expect(screen.getByText('Performed by (filled in automatically)')).toBeTruthy();
  });

  it('logs/new is the work note page, not the Details page', async () => {
    startAt(`${INSTRUMENT_PATH}/logs/new`);
    await screen.findByText('Work note');
    expect(mockSubscribeLog).not.toHaveBeenCalled();
    expect(screen.queryByText('Loading work entry...')).toBeNull();
    expect(screen.queryByText('This work entry no longer exists.')).toBeNull();
  });

  it('Check and save with a missing field shows the error and writes nothing', async () => {
    startAt(`${INSTRUMENT_PATH}/logs/new`);
    await screen.findByText('Work note');
    fireEvent.click(screen.getByRole('button', { name: 'Check and save' }));
    expect(screen.getByText('Please fill in: Type, Description.')).toBeTruthy();
    expect(screen.queryByText('Save this work entry?')).toBeNull();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('summary → Back to edit keeps the values and writes nothing', async () => {
    startAt(`${INSTRUMENT_PATH}/logs/new`);
    await screen.findByText('Work note');
    fireEvent.click(screen.getByLabelText('Repair'));
    typeIn(description(), 'Replaced load cell cable');
    typeIn(screen.getByPlaceholderText('Service report / quotation / PO'), 'SR-77');
    fireEvent.click(screen.getByLabelText('Done'));

    fireEvent.click(screen.getByRole('button', { name: 'Check and save' }));
    const summary = screen.getByRole('region', { name: 'Save this work entry?' });
    expect(within(summary).getByText('Repair')).toBeTruthy();
    expect(within(summary).getByText('Done')).toBeTruthy();
    expect(within(summary).getByText('SR-77')).toBeTruthy();
    expect(within(summary).getByText('No new files')).toBeTruthy();
    expect(mockCreate).not.toHaveBeenCalled();

    fireEvent.click(within(summary).getByRole('button', { name: 'Back to edit' }));
    expect(screen.queryByText('Save this work entry?')).toBeNull();
    expect((screen.getByLabelText('Repair') as HTMLInputElement).checked).toBe(true);
    expect(description().value).toBe('Replaced load cell cable');
    expect((screen.getByPlaceholderText('Service report / quotation / PO') as HTMLInputElement).value).toBe('SR-77');
    expect((screen.getByLabelText('Done') as HTMLInputElement).checked).toBe(true);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('clicking the ticked work status clears it (not stated)', async () => {
    startAt(`${INSTRUMENT_PATH}/logs/new`);
    await screen.findByText('Work note');
    const done = screen.getByLabelText('Done') as HTMLInputElement;
    const pending = screen.getByLabelText('Pending') as HTMLInputElement;
    fireEvent.click(done);
    expect(done.checked).toBe(true);
    fireEvent.click(pending);
    expect(done.checked).toBe(false);
    expect(pending.checked).toBe(true);
    fireEvent.click(pending);
    expect(pending.checked).toBe(false);
    expect(done.checked).toBe(false);
  });

  it('summary → Save calls createInstrumentLog once and lands on the instrument page with the message', async () => {
    startAt(INSTRUMENT_PATH);
    fireEvent.click(await screen.findByRole('button', { name: 'Add work entry' }));
    await screen.findByText('Work note');
    fireEvent.click(screen.getByLabelText('PM'));
    typeIn(description(), 'Yearly PM');
    fireEvent.click(screen.getByRole('button', { name: 'Check and save' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await screen.findByText('Work entry saved.');
    expect(window.location.pathname).toBe(INSTRUMENT_PATH);
    expect(screen.getByText('History')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(mockCreate).toHaveBeenCalledTimes(1);
    const [instrumentId, customerCode, input] = mockCreate.mock.calls[0];
    expect(instrumentId).toBe('inst1');
    expect(customerCode).toBe('C1');
    expect(input).toMatchObject({ kind: 'pm', description: 'Yearly PM', performedBy: 'Somchai Tech' });

    // No stray guard entry: Back goes to the work note page, once more to the instrument page.
    await act(async () => window.history.back());
    await screen.findByText('Work note', undefined, AFTER_BACK);
    expect(screen.queryByRole('dialog')).toBeNull();
    await act(async () => window.history.back());
    await screen.findByRole('button', { name: 'Add work entry' }, AFTER_BACK);
    expect(window.location.pathname).toBe(INSTRUMENT_PATH);
    // the message was shown once only
    expect(screen.queryByText('Work entry saved.')).toBeNull();
  });

  it('Edit opens the work note filled in; a later snapshot does not overwrite typed text; Save returns to Details', async () => {
    startAt(`${INSTRUMENT_PATH}/logs/log1`);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    await screen.findByText('Work note');
    expect(window.location.pathname).toBe(`${INSTRUMENT_PATH}/logs/log1/edit`);
    expect(screen.getByText('Edit work entry')).toBeTruthy();
    expect(description().value).toBe('Old text');
    expect((screen.getByLabelText('Repair') as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText('First Person')).toBeTruthy();

    typeIn(description(), 'New text');
    act(() => logCallbacks.forEach((cb) => cb({ ...ENTRY, description: 'Server text' })));
    expect(description().value).toBe('New text');

    fireEvent.click(screen.getByRole('button', { name: 'Check and save' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('Work entry saved.');
    expect(window.location.pathname).toBe(`${INSTRUMENT_PATH}/logs/log1`);
    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(mockUpdate.mock.calls[0][0]).toBe('log1');
    expect(mockUpdate.mock.calls[0][1]).toMatchObject({ description: 'New text', performedBy: 'First Person' });
  });

  it('a missing entry on the Edit page shows the plain message', async () => {
    currentEntry = null;
    startAt(`${INSTRUMENT_PATH}/logs/gone/edit`);
    await screen.findByText('This work entry no longer exists.');
  });

  it('opening and leaving without typing shows no dialog (Cancel, ← Back, bottom bar, browser Back)', async () => {
    startAt(INSTRUMENT_PATH);
    fireEvent.click(await screen.findByRole('button', { name: 'Add work entry' }));
    await screen.findByText('Work note');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await screen.findByRole('button', { name: 'Add work entry' });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Add work entry' }));
    await screen.findByText('Work note');
    fireEvent.click(screen.getByRole('link', { name: '← Back to instrument' }));
    await screen.findByRole('button', { name: 'Add work entry' });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Add work entry' }));
    await screen.findByText('Work note');
    fireEvent.click(screen.getByRole('link', { name: 'Jobs' }));
    await screen.findByText('Jobs page');
    expect(screen.queryByRole('dialog')).toBeNull();

    await act(async () => window.history.back());
    await screen.findByText('Work note', undefined, AFTER_BACK);
    await act(async () => window.history.back());
    await screen.findByRole('button', { name: 'Add work entry' }, AFTER_BACK);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('after typing, Cancel, the bottom bar and Sign out ask first; Stay keeps the text', async () => {
    startAt(INSTRUMENT_PATH);
    fireEvent.click(await screen.findByRole('button', { name: 'Add work entry' }));
    await screen.findByText('Work note');
    typeIn(description(), 'Half written');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await screen.findByRole('dialog');
    fireEvent.click(screen.getByRole('button', { name: 'Stay' }));
    expect(description().value).toBe('Half written');

    fireEvent.click(screen.getByRole('link', { name: 'Jobs' }));
    await screen.findByRole('dialog');
    expect(window.location.pathname).toBe(`${INSTRUMENT_PATH}/logs/new`);
    fireEvent.click(screen.getByRole('button', { name: 'Stay' }));
    expect(screen.queryByText('Jobs page')).toBeNull();

    fireEvent.click(screen.getByTitle('Sign out'));
    await screen.findByRole('dialog');
    fireEvent.click(screen.getByRole('button', { name: 'Stay' }));
    expect(mockLogout).not.toHaveBeenCalled();
    expect(description().value).toBe('Half written');

    await act(async () => window.history.back());
    await screen.findByRole('dialog');
    expect(window.location.pathname).toBe(`${INSTRUMENT_PATH}/logs/new`);
    fireEvent.click(screen.getByRole('button', { name: 'Stay' }));
    expect(description().value).toBe('Half written');

    fireEvent.click(screen.getByRole('link', { name: 'Jobs' }));
    await screen.findByRole('dialog');
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    await screen.findByText('Jobs page');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
