/** @vitest-environment jsdom */
/**
 * Phase 96 — the Follow-up page's two tabs: "Due / overdue" opens first, a job
 * that is not Completed adds no row, "All calibrated" shows the register's
 * machine name, the open-job badge, no-date rows last, and the sort headers.
 */

import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Equipment, Job } from '../../types';
import type { CustomerInstrument } from '../../services/customerInstrumentList';
import { CustomerFollowUpPage } from '../CustomerFollowUpPage';

const CUSTOMERS = [
  {
    customerCode: 'C1',
    name: 'Customer One',
    contact: 'Khun Somchai',
    address: '',
    phone: '081-234-5678',
    email: 'one@example.com',
  },
];

vi.mock('../../services/firebase', () => ({
  db: {},
  collection: vi.fn(() => ({})),
  query: vi.fn(() => ({})),
  orderBy: vi.fn(() => ({})),
  onSnapshot: (_q: unknown, next: (snap: unknown) => void) => {
    next({ docs: CUSTOMERS.map((c) => ({ id: c.customerCode, data: () => c })) });
    return () => {};
  },
}));

const REGISTER: CustomerInstrument[] = [
  {
    id: 'inst-1',
    customerCode: 'C1',
    serialNumber: 'S1',
    serialKey: 'S1',
    name: 'UTM Alpha',
    dossierNo: 'D-1',
    dossierKey: 'D-1',
    assetTag: '',
    manufacturer: '',
    model: '',
    type: '',
    location: '',
    softwareName: '',
    softwareVersion: '',
  },
];

vi.mock('../../services/customerInstrumentService', () => ({
  subscribeToAllCustomerInstruments: (cb: (list: CustomerInstrument[]) => void) => {
    cb(REGISTER);
    return () => {};
  },
}));

function item(serialNumber: string, name: string, calibrationDate: string): Equipment {
  return {
    id: `eq-${serialNumber}-${name}`,
    name,
    manufacturer: 'Acme',
    model: 'M1',
    serialNumber,
    calibrationDate,
    calibrationPoint: '',
    calibrationMethods: '',
    accessories: '',
    machineLocation: '',
    remark: '',
  };
}

function job(id: string, status: Job['status'], equipment: Equipment[]): Job {
  return {
    id,
    jobId: id.toUpperCase(),
    title: 't',
    status,
    customerCode: 'C1',
    customerName: 'Customer One',
    customerContact: '',
    createdAt: new Date(2026, 0, 1),
    updatedAt: new Date(2026, 0, 1),
    createdBy: 'u',
    equipment,
  };
}

const JOBS: Job[] = [
  // Not due (due 2027-10-01): only in "All calibrated".
  job('j-a', 'Completed', [item('S1', 'Force', '2026-10-01')]),
  // Overdue (due 2026-11-01): in both tabs; the instrument also sits in a Halt job.
  job('j-b', 'Completed', [item('S2', 'Speed', '2025-11-01')]),
  job('j-halt', 'Halt', [item('S2', 'Speed', '')]),
  // Overdue if counted, but the job is not Completed: in neither tab.
  job('j-ip', 'In Progress', [item('IP1', 'Force', '2025-10-01')]),
  // Completed with no calibration date: last row of "All calibrated".
  job('j-nodate', 'Completed', [item('N1', 'Force', '')]),
];

const STABLE_JOBS = { jobs: JOBS, loading: false, error: null };
vi.mock('../../hooks/useJobs', () => ({ useJobs: () => STABLE_JOBS }));

const STABLE_TOAST = { success: vi.fn(), error: vi.fn() };
vi.mock('../../hooks/useToast', () => ({ useToast: () => STABLE_TOAST }));

function renderPage() {
  return render(
    <MemoryRouter>
      <CustomerFollowUpPage />
    </MemoryRouter>
  );
}

/** Serial No. of each "All calibrated" row, in table order (column 7). */
function calibratedSerials(): string[] {
  return screen.getAllByTestId('calibrated-row').map((tr) => tr.querySelectorAll('td')[6].textContent ?? '');
}

describe('Phase 96 — Follow-up page tabs', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 11, 9, 0, 0)); // 2026-12-11 local
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('opens on "Due / overdue" with both counts', () => {
    renderPage();
    const due = screen.getByRole('tab', { name: 'Due / overdue (1)' });
    const all = screen.getByRole('tab', { name: 'All calibrated (3)' });
    expect(due.getAttribute('aria-selected')).toBe('true');
    expect(all.getAttribute('aria-selected')).toBe('false');
  });

  it("an In Progress job's dated item is in neither tab", () => {
    renderPage();
    expect(screen.queryByText('IP1')).toBeNull();
    expect(screen.getByText('S2')).toBeTruthy(); // the overdue Completed one is there
    fireEvent.click(screen.getByRole('tab', { name: /All calibrated/ }));
    expect(calibratedSerials()).not.toContain('IP1');
    expect(screen.queryByText('IP1')).toBeNull();
  });

  it('"All calibrated" shows a Completed instrument with its register machine name', () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: /All calibrated/ }));
    const row = screen.getAllByTestId('calibrated-row').find((tr) => tr.querySelectorAll('td')[6].textContent === 'S1')!;
    const cells = row.querySelectorAll('td');
    expect(cells[0].textContent).toBe('C1');
    expect(cells[1].textContent).toBe('Customer One');
    expect(cells[2].textContent).toBe('Force');
    expect(cells[3].textContent).toBe('UTM Alpha');
    expect(cells[8].textContent).toBe('01/10/2026');
    expect(cells[9].textContent).toBe('01/10/2027');
    expect(cells[10].textContent).toBe('Khun Somchai');
    expect(within(row).getByText('081-234-5678').getAttribute('href')).toBe('tel:0812345678');
    expect(within(row).getByText('one@example.com').getAttribute('href')).toBe('mailto:one@example.com');
    expect(within(row).getByText('J-A').getAttribute('href')).toBe('/jobs/j-a');
  });

  it('the badge appears on a Completed instrument that also sits in a Halt job, in both tabs', () => {
    renderPage();
    const badgeText = 'Being recalibrated — J-HALT (Halt)';
    expect(screen.getByText(badgeText).getAttribute('href')).toBe('/jobs/j-halt');
    fireEvent.click(screen.getByRole('tab', { name: /All calibrated/ }));
    const badges = screen.getAllByText(badgeText);
    expect(badges).toHaveLength(1);
    const row = badges[0].closest('tr')!;
    expect(row.querySelectorAll('td')[6].textContent).toBe('S2');
  });

  it('no-date row is last, and clicking Calibration date reverses the order (no-date stays last)', () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: /All calibrated/ }));
    expect(calibratedSerials()).toEqual(['S1', 'S2', 'N1']);
    expect(screen.getByText('No calibration date — open the job to fix it')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Calibration date/ }));
    expect(calibratedSerials()).toEqual(['S2', 'S1', 'N1']);

    fireEvent.click(screen.getByRole('button', { name: /Calibration date/ }));
    expect(calibratedSerials()).toEqual(['S1', 'S2', 'N1']);
  });

  it('a filter narrows the list and Clear restores it', () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: /All calibrated/ }));
    fireEvent.change(screen.getByLabelText('Calibration type'), { target: { value: 'Speed' } });
    expect(calibratedSerials()).toEqual(['S2']);
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'zzz' } });
    expect(screen.getByText('No instruments match the filters')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(calibratedSerials()).toEqual(['S1', 'S2', 'N1']);
  });
});
