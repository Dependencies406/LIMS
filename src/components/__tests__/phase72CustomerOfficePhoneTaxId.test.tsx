/** @vitest-environment jsdom */
/**
 * Phase 72 — Customer form: Office Phone, Tax ID, and "Phone" renamed
 * "Contact Phone" (the stored field is still `phone`).
 *
 * Owner's rulings: both new fields are optional; a Tax ID must be exactly
 * 13 digits (spaces and dashes are allowed while typing and are not saved).
 */

import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';

const { mockSetDoc, mockUpdateDoc, mockGetNextCustomerId, mockIncrement, mockCreateCustomer } = vi.hoisted(
  () => ({
    mockSetDoc: vi.fn(),
    mockUpdateDoc: vi.fn(),
    mockGetNextCustomerId: vi.fn(),
    mockIncrement: vi.fn(),
    mockCreateCustomer: vi.fn(),
  })
);

vi.mock('../../services/firebase', () => ({
  db: {},
  doc: vi.fn((_db: unknown, ...path: string[]) => ({ path: path.join('/') })),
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
  mockGetNextCustomerId.mockResolvedValue('CUS-26007');
  mockCreateCustomer.mockImplementation(async (data: { customerCode: string }) => data.customerCode);
  mockIncrement.mockResolvedValue(undefined);
});

afterEach(cleanup);

/** The input that belongs to a label (the form's labels are not wired with htmlFor). */
function inputUnderLabel(labelText: string): HTMLInputElement {
  const label = screen.getByText(labelText, { selector: 'label' });
  return label.parentElement!.querySelector('input, textarea') as HTMLInputElement;
}

async function openNewCustomerForm() {
  render(<CustomerModal customer={null} onClose={() => {}} onSuccess={() => {}} />);
  await waitFor(() => {
    expect((screen.getAllByRole('textbox')[0] as HTMLInputElement).value).toBe('CUS-26007');
  });
}

describe('CustomerModal Office Phone and Tax ID (Phase 72)', () => {
  it('1. a 12-digit Tax ID shows "Tax ID must be 13 digits" and nothing is saved', async () => {
    await openNewCustomerForm();

    fireEvent.change(inputUnderLabel('Name'), { target: { value: 'Acme Testing Ltd' } });
    fireEvent.change(inputUnderLabel('Tax ID'), { target: { value: '123456789012' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Customer' }));

    expect(await screen.findByText('Tax ID must be 13 digits')).toBeTruthy();
    expect(mockCreateCustomer).not.toHaveBeenCalled();
    expect(mockIncrement).not.toHaveBeenCalled();
    expect(mockUpdateDoc).not.toHaveBeenCalled();
    expect(mockSetDoc).not.toHaveBeenCalled();
  });

  it('2. a Tax ID typed with dashes is saved as 13 digits only, with the Office Phone', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      await openNewCustomerForm();

      fireEvent.change(inputUnderLabel('Name'), { target: { value: 'Acme Testing Ltd' } });
      fireEvent.change(inputUnderLabel('Office Phone'), { target: { value: '02-123-4567' } });
      fireEvent.change(inputUnderLabel('Tax ID'), { target: { value: '0-1055-12345-67-8' } });
      fireEvent.click(screen.getByRole('button', { name: 'Create Customer' }));

      await waitFor(() => expect(mockCreateCustomer).toHaveBeenCalledTimes(1));
      expect(mockCreateCustomer.mock.calls[0][0]).toMatchObject({
        customerCode: 'CUS-26007',
        officePhone: '02-123-4567',
        taxId: '0105512345678',
      });
      expect(screen.queryByText('Tax ID must be 13 digits')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('3. an existing customer saves with Office Phone and Tax ID left blank (and keeps Contact Phone)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const existing: any = {
        customerCode: 'CUS-26001',
        name: 'Old Name',
        contact: 'Somchai',
        address: '',
        email: '',
        phone: '081-000-0000',
      };
      render(<CustomerModal customer={existing} onClose={() => {}} onSuccess={() => {}} />);

      // The old Phone field now reads "Contact Phone" and still holds the old number.
      expect(inputUnderLabel('Contact Phone').value).toBe('081-000-0000');
      expect(inputUnderLabel('Office Phone').value).toBe('');
      expect(inputUnderLabel('Tax ID').value).toBe('');

      fireEvent.click(screen.getByRole('button', { name: 'Update Customer' }));

      await waitFor(() => expect(mockUpdateDoc).toHaveBeenCalledTimes(1));
      expect(mockUpdateDoc.mock.calls[0][1]).toMatchObject({
        phone: '081-000-0000',
        officePhone: '',
        taxId: '',
      });
      expect(screen.queryByText('Tax ID must be 13 digits')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
