/** @vitest-environment jsdom */
/**
 * Phase 71 — the Customers page uses the SAME customer-number counter as the
 * Job form (system/customerIdSettings, the one Settings shows as "Next: ...").
 *
 * Before: CustomerModal had its own counter (settings/customerCounter, hard-coded
 * "CM-") and wrote the customer with a raw setDoc. Two bugs followed:
 *   - the Settings counter never moved, so the Job form later offered a number
 *     already in use;
 *   - a lagging page counter could offer a number the Job form had already used,
 *     and setDoc silently OVERWROTE that customer.
 *
 * Owner's ruling: if the offered number is taken, show the error and stop.
 */

import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';

const {
  mockSetDoc,
  mockUpdateDoc,
  mockDoc,
  mockGetNextCustomerId,
  mockIncrement,
  mockCreateCustomer,
  callOrder,
} = vi.hoisted(() => ({
  mockSetDoc: vi.fn(),
  mockUpdateDoc: vi.fn(),
  mockDoc: vi.fn((_db: unknown, ...path: string[]) => ({ path: path.join('/') })),
  mockGetNextCustomerId: vi.fn(),
  mockIncrement: vi.fn(),
  mockCreateCustomer: vi.fn(),
  callOrder: [] as string[],
}));

vi.mock('../../services/firebase', () => ({
  db: {},
  doc: mockDoc,
  setDoc: mockSetDoc,
  updateDoc: mockUpdateDoc,
  deleteDoc: vi.fn(),
  getDoc: vi.fn(async () => ({ exists: () => false, data: () => ({}) })),
  serverTimestamp: vi.fn(() => 'SERVER_TS'),
}));

vi.mock('../../services/customerIdService', () => ({
  getNextCustomerId: mockGetNextCustomerId,
  incrementCustomerIdSequence: mockIncrement,
}));

vi.mock('../../services/customerService', () => ({
  customerService: { createCustomer: mockCreateCustomer },
}));

// App fix 11 (2026-12-16): CustomerModal reads the signed-in user (Recycle Bin move needs the uid).
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ currentUser: { uid: 'test-user' } }) }));
vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

import { CustomerModal } from '../CustomerModal';

beforeEach(() => {
  vi.clearAllMocks();
  callOrder.length = 0;
  mockGetNextCustomerId.mockResolvedValue('CUS-26007');
  mockCreateCustomer.mockImplementation(async (data: { customerCode: string }) => {
    callOrder.push('createCustomer');
    return data.customerCode;
  });
  mockIncrement.mockImplementation(async () => {
    callOrder.push('increment');
  });
});

afterEach(cleanup);

/** Paths of every document the modal tried to address through `doc()`. */
function docPaths(): string[] {
  return mockDoc.mock.calls.map((c) => (c.slice(1) as string[]).join('/'));
}

async function openNewCustomerForm(onSuccess = vi.fn()) {
  render(<CustomerModal customer={null} onClose={() => {}} onSuccess={onSuccess} />);
  // The code is filled asynchronously from getNextCustomerId.
  await waitFor(() => {
    expect((screen.getAllByRole('textbox')[0] as HTMLInputElement).value).toBe('CUS-26007');
  });
  return onSuccess;
}

function fillNameAndSubmit(name = 'Acme Testing Ltd') {
  // Second text input is Name (Customer Code is first).
  const nameInput = screen.getAllByRole('textbox')[1] as HTMLInputElement;
  fireEvent.change(nameInput, { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: 'Create Customer' }));
}

describe('CustomerModal numbering (Phase 71)', () => {
  it('1. a new customer is offered the number from getNextCustomerId (the Settings counter)', async () => {
    await openNewCustomerForm();

    expect(mockGetNextCustomerId).toHaveBeenCalledTimes(1);
    expect((screen.getAllByRole('textbox')[0] as HTMLInputElement).value).toBe('CUS-26007');
    // The old per-page counter is never read.
    expect(docPaths()).not.toContain('settings/customerCounter');
  });

  it('2. Save creates through customerService.createCustomer, THEN bumps the Settings counter once', async () => {
    const onSuccess = vi.fn();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      await openNewCustomerForm(onSuccess);
      fillNameAndSubmit();

      await waitFor(() => expect(mockIncrement).toHaveBeenCalledTimes(1));

      expect(mockCreateCustomer).toHaveBeenCalledTimes(1);
      expect(mockCreateCustomer.mock.calls[0][0]).toMatchObject({
        customerCode: 'CUS-26007',
        name: 'Acme Testing Ltd',
      });
      expect(callOrder).toEqual(['createCustomer', 'increment']);

      // No raw write to customers/* and no write to the old counter.
      expect(mockSetDoc).not.toHaveBeenCalled();
      expect(docPaths()).not.toContain('settings/customerCounter');
      expect(docPaths().some((p) => p.startsWith('customers/'))).toBe(false);

      await vi.advanceTimersByTimeAsync(1100);
      expect(onSuccess).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('3. a taken number shows the error and stops: no increment, no setDoc, no onSuccess', async () => {
    mockCreateCustomer.mockRejectedValueOnce(new Error('Customer code CUS-26007 already exists'));
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onSuccess = vi.fn();
    try {
      await openNewCustomerForm(onSuccess);
      fillNameAndSubmit();

      expect(await screen.findByText('Customer code CUS-26007 already exists')).toBeTruthy();

      await vi.advanceTimersByTimeAsync(2000);
      expect(mockIncrement).not.toHaveBeenCalled();
      expect(mockSetDoc).not.toHaveBeenCalled();
      expect(onSuccess).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('3b. an error with no message keeps the generic text', async () => {
    mockCreateCustomer.mockRejectedValueOnce({});
    await openNewCustomerForm();
    fillNameAndSubmit();

    expect(await screen.findByText('Failed to save customer. Please try again.')).toBeTruthy();
    expect(mockIncrement).not.toHaveBeenCalled();
  });

  it('4. editing an existing customer still uses updateDoc and never touches the counter', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const existing: any = {
        customerCode: 'CUS-26001',
        name: 'Old Name',
        contact: '',
        address: '',
        email: '',
        phone: '',
      };
      render(<CustomerModal customer={existing} onClose={() => {}} onSuccess={() => {}} />);

      const nameInput = screen.getAllByRole('textbox')[1] as HTMLInputElement;
      fireEvent.change(nameInput, { target: { value: 'New Name' } });
      fireEvent.click(screen.getByRole('button', { name: 'Update Customer' }));

      await waitFor(() => expect(mockUpdateDoc).toHaveBeenCalledTimes(1));
      expect(mockUpdateDoc.mock.calls[0][1]).toMatchObject({ name: 'New Name' });
      expect(docPaths()).toContain('customers/CUS-26001');

      expect(mockGetNextCustomerId).not.toHaveBeenCalled();
      expect(mockCreateCustomer).not.toHaveBeenCalled();
      expect(mockIncrement).not.toHaveBeenCalled();
      expect(mockSetDoc).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
