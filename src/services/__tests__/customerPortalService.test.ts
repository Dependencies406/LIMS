import { describe, it, expect, beforeEach, vi } from 'vitest';

// Hoisted so the vi.mock factory below can reference them and each test can
// inspect or override them.
const mocks = vi.hoisted(() => ({
  callable: vi.fn(),
  httpsCallable: vi.fn(),
  DELETE_FIELD: { __deleteField: true },
}));

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  const fake = createFakeFirestore();
  return {
    ...fake,
    // The shared fake has no deleteField(). Real Firestore removes a field
    // whose update value is the deleteField() sentinel; do the same here.
    deleteField: () => mocks.DELETE_FIELD,
    updateDoc: async (ref: { path: string }, data: Record<string, unknown>) => {
      await fake.updateDoc(ref as any, data as any);
      const entry = fake.store.get(ref.path)!;
      for (const [key, value] of Object.entries(data)) {
        if (value === mocks.DELETE_FIELD) delete entry.data[key];
      }
    },
    functions: {},
    httpsCallable: mocks.httpsCallable,
  };
});

import * as firebaseMock from '../firebase';
import {
  issuePortalCode,
  removePortalCode,
  lookupCustomerByPortalCode,
} from '../customerPortalService';
import { normalizePortalCode } from '../../utils/portalCode';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

function seedCustomer(id: string, extra: Record<string, unknown> = {}) {
  store().set(`customers/${id}`, {
    data: { name: `Customer ${id}`, contact: 'K. Somchai', address: 'Bangkok', ...extra },
    version: 0,
  });
}

/** A byte source for crypto.getRandomValues that replays fixed bytes, round by round. */
function scriptRandomBytes(rounds: number[][]) {
  let call = 0;
  return vi.spyOn(crypto, 'getRandomValues').mockImplementation(((array: Uint8Array) => {
    const bytes = rounds[Math.min(call, rounds.length - 1)];
    call += 1;
    array.set(bytes.slice(0, array.length));
    return array;
  }) as typeof crypto.getRandomValues);
}

const BYTES_A = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; // -> 'ABCDEFGHJK'
const BYTES_B = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19]; // -> 'LMNPQRSTUV'

beforeEach(() => {
  store().clear();
  vi.restoreAllMocks();
  mocks.callable.mockReset();
  mocks.httpsCallable.mockReset();
  mocks.httpsCallable.mockReturnValue(mocks.callable);
});

describe('issuePortalCode', () => {
  it('writes a valid normalised code and an issue time, and returns the code', async () => {
    seedCustomer('CM-25001');

    const code = await issuePortalCode('CM-25001');

    expect(normalizePortalCode(code)).toBe(code);
    const data = store().get('customers/CM-25001')!.data;
    expect(data.portalCode).toBe(code);
    expect(typeof data.portalCodeIssuedAt?.toDate).toBe('function'); // serverTimestamp resolved
    // Nothing else on the customer moved.
    expect(data.name).toBe('Customer CM-25001');
    expect(data.contact).toBe('K. Somchai');
  });

  it('regenerates when another customer already holds the generated code', async () => {
    seedCustomer('CM-25001');
    seedCustomer('CM-25002', { portalCode: 'ABCDEFGHJK' });
    const spy = scriptRandomBytes([BYTES_A, BYTES_B]);

    const code = await issuePortalCode('CM-25001');

    expect(code).toBe('LMNPQRSTUV');
    expect(spy).toHaveBeenCalledTimes(2);
    expect(store().get('customers/CM-25001')!.data.portalCode).toBe('LMNPQRSTUV');
    // The other customer's code is untouched.
    expect(store().get('customers/CM-25002')!.data.portalCode).toBe('ABCDEFGHJK');
  });

  it('a reissue always changes the code, even if the draw repeats the current one', async () => {
    seedCustomer('CM-25001', { portalCode: 'ABCDEFGHJK' });
    scriptRandomBytes([BYTES_A, BYTES_B]);

    expect(await issuePortalCode('CM-25001')).toBe('LMNPQRSTUV');
    expect(store().get('customers/CM-25001')!.data.portalCode).toBe('LMNPQRSTUV');
  });

  it('gives up with an error, writing nothing, if every draw is taken', async () => {
    seedCustomer('CM-25001');
    seedCustomer('CM-25002', { portalCode: 'ABCDEFGHJK' });
    scriptRandomBytes([BYTES_A]);

    await expect(issuePortalCode('CM-25001')).rejects.toThrow('Could not issue a unique portal code');
    expect(store().get('customers/CM-25001')!.data.portalCode).toBeUndefined();
  });

  it('fails for a customer that does not exist (does not create one)', async () => {
    await expect(issuePortalCode('CM-99999')).rejects.toThrow();
    expect(store().has('customers/CM-99999')).toBe(false);
  });
});

describe('removePortalCode', () => {
  it('clears both the code and the issue time, and nothing else', async () => {
    seedCustomer('CM-25001', { portalCode: 'ABCDEFGHJK', portalCodeIssuedAt: { toDate: () => new Date() } });

    await removePortalCode('CM-25001');

    const data = store().get('customers/CM-25001')!.data;
    expect('portalCode' in data).toBe(false);
    expect('portalCodeIssuedAt' in data).toBe(false);
    expect(data.name).toBe('Customer CM-25001');
  });
});

describe('lookupCustomerByPortalCode', () => {
  const customer = {
    customerCode: 'CM-25001',
    name: 'Acme Testing Co.',
    address: 'Bangkok',
    contact: 'K. Somchai',
    email: 'qa@acme.example',
    phone: '02-000-0000',
  };

  const item = (serialNumber: string, calibrationDate: string, extra: Record<string, unknown> = {}) => ({
    name: 'Force',
    manufacturer: 'Instron',
    model: '5982',
    serialNumber,
    calibrationDate,
    certificateNumber: '',
    ...extra,
  });

  it('calls the function by name with the typed code', async () => {
    mocks.callable.mockResolvedValue({ data: { customer, jobs: [] } });

    await lookupCustomerByPortalCode('abcde-fghjk');

    expect(mocks.httpsCallable).toHaveBeenCalledWith({}, 'lookupCustomerByPortalCode');
    expect(mocks.callable).toHaveBeenCalledWith({ code: 'abcde-fghjk' });
  });

  it('maps createdAtMs to a Date: it breaks a same-date tie exactly as on the staff page', async () => {
    // Two jobs calibrate the same instrument on the same day. Only createdAt can
    // decide which is latest, so the result proves createdAtMs became a Date
    // (buildEquipmentRows treats anything else as 0 and would keep the first).
    mocks.callable.mockResolvedValue({
      data: {
        customer,
        jobs: [
          {
            id: 'job-old', jobId: 'J-001', status: 'Completed', customerCode: 'CM-25001',
            customerName: 'Acme Testing Co.', certificateNumber: '',
            createdAtMs: Date.UTC(2026, 0, 1),
            equipment: [item('SN-1', '2026-03-01', { certificateNumber: 'CERT-OLD' })],
          },
          {
            id: 'job-new', jobId: 'J-002', status: 'Completed', customerCode: 'CM-25001',
            customerName: 'Acme Testing Co.', certificateNumber: '',
            createdAtMs: Date.UTC(2026, 1, 1),
            equipment: [item('SN-1', '2026-03-01', { certificateNumber: 'CERT-NEW' })],
          },
        ],
      },
    });

    const { rows } = await lookupCustomerByPortalCode('ABCDE-FGHJK');

    expect(rows).toHaveLength(1);
    expect(rows[0].certificateNumber).toBe('CERT-NEW');
    expect(rows[0].jobDocId).toBe('job-new');
  });

  it('returns the customer as sent, and only this customer\'s latest rows', async () => {
    mocks.callable.mockResolvedValue({
      data: {
        customer,
        jobs: [
          {
            id: 'job-1', jobId: 'J-001', status: 'Completed', customerCode: 'CM-25001',
            customerName: 'Acme Testing Co.', certificateNumber: '',
            createdAtMs: Date.UTC(2025, 0, 10),
            equipment: [item('SN-1', '2025-01-10'), item('SN-2', '2025-01-10')],
          },
          {
            id: 'job-2', jobId: 'J-002', status: 'Completed', customerCode: 'CM-25001',
            customerName: 'Acme Testing Co.', certificateNumber: '',
            createdAtMs: Date.UTC(2026, 0, 10),
            equipment: [item('SN-1', '2026-01-10')], // recalibrates SN-1
          },
          {
            // Defence in depth: a job for another customer must never surface.
            id: 'job-x', jobId: 'J-999', status: 'Completed', customerCode: 'CM-25002',
            customerName: 'Someone Else', certificateNumber: '',
            createdAtMs: Date.UTC(2026, 0, 10),
            equipment: [item('SN-X', '2026-01-10')],
          },
        ],
      },
    });

    const result = await lookupCustomerByPortalCode('ABCDE-FGHJK');

    expect(result.customer).toEqual(customer);
    const bySerial = Object.fromEntries(result.rows.map((r) => [r.serialNumber, r]));
    expect(Object.keys(bySerial).sort()).toEqual(['SN-1', 'SN-2']);
    expect(bySerial['SN-1'].calibrationDate).toBe('2026-01-10'); // latest only
    expect(bySerial['SN-1'].dueDate).toBe('2027-01-10');
    expect(bySerial['SN-2'].calibrationDate).toBe('2025-01-10');
    expect(result.rows.every((r) => r.isLatest && r.customerCode === 'CM-25001')).toBe(true);
  });

  it('a null createdAtMs still produces a row (same fallback as firestoreToDate)', async () => {
    mocks.callable.mockResolvedValue({
      data: {
        customer,
        jobs: [
          {
            id: 'job-1', jobId: 'J-001', status: 'Completed', customerCode: 'CM-25001',
            customerName: 'Acme Testing Co.', certificateNumber: '',
            createdAtMs: null,
            equipment: [item('SN-1', '2026-01-10')],
          },
        ],
      },
    });

    const { rows } = await lookupCustomerByPortalCode('ABCDE-FGHJK');

    expect(rows).toHaveLength(1);
    expect(rows[0].serialNumber).toBe('SN-1');
  });

  it('passes the function\'s not-found error through', async () => {
    const notFound = Object.assign(new Error('Company code not recognised.'), { code: 'functions/not-found' });
    mocks.callable.mockRejectedValue(notFound);

    await expect(lookupCustomerByPortalCode('ZZZZZ-ZZZZZ')).rejects.toBe(notFound);
  });
});
