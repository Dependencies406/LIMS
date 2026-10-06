/**
 * Public form + company code (Phase 46B-2): the pure helpers that apply a
 * lookup result to the service-request form, and agreement between the
 * customers rule's portal-code pattern and the code alphabet.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { ServiceRequestEquipment, ServiceRequestInput } from '../../types';
import type { CustomerEquipmentRow } from '../../services/customerEquipmentHistory';
import type { PortalCustomer } from '../../services/customerPortalService';
import { applyPortalCustomer, equipmentFromPortalRow, addPortalRow } from '../portalForm';
import { PORTAL_CODE_ALPHABET, PORTAL_CODE_LENGTH } from '../portalCode';

/** The form's default equipment row (ServiceRequestModal.tsx, initial state). */
const EMPTY_ROW: ServiceRequestEquipment = {
  name: '',
  manufacturer: '',
  model: '',
  capacity: '',
  serialNumber: '',
  calibrationPoint: '',
  calibrationMethods: '',
  unit: '',
  resolution: '',
  assetTag: '',
  note: '',
  accessories: '',
  machineLocation: '',
  calibrationDate: '',
  certificateNumber: '',
};

function baseForm(overrides: Partial<ServiceRequestInput> = {}): ServiceRequestInput {
  return {
    customerCompanyName: '',
    address: '',
    contactName: '',
    email: '',
    phoneNumber: '',
    fax: '',
    customerReference: '',
    requestedCalibrationDate: '',
    generalRemarks: '',
    serviceInformation: { serviceRequested: 'Calibration', statementOfConformity: 'Not required' },
    equipment: [{ ...EMPTY_ROW }],
    ...overrides,
  } as ServiceRequestInput;
}

const CUSTOMER: PortalCustomer = {
  customerCode: 'CM-25001',
  name: 'Acme Testing Co.',
  address: '1 Test Road, Bangkok',
  contact: 'K. Somchai',
  email: 'qa@acme.example',
  phone: '02-000-0000',
};

function row(overrides: Partial<CustomerEquipmentRow> = {}): CustomerEquipmentRow {
  return {
    jobDocId: 'job-1',
    jobId: 'J-001',
    customerCode: 'CM-25001',
    customerName: 'Acme Testing Co.',
    jobCustomerContact: '',
    jobCustomerPhone: '',
    jobCustomerEmail: '',
    equipmentName: 'Force',
    certificateNumber: 'CERT-1',
    manufacturer: 'Instron',
    model: '5982',
    serialNumber: 'SN-1',
    calibrationDate: '2026-01-10',
    dueDate: '2027-01-10',
    daysUntilDue: 100,
    status: 'not-due',
    isLatest: true,
    ...overrides,
  };
}

describe('applyPortalCustomer', () => {
  it('sets company name, address and customer code from the record', () => {
    const next = applyPortalCustomer(
      baseForm({ customerCompanyName: 'acme', address: 'typed address' }),
      CUSTOMER
    );
    expect(next.customerCompanyName).toBe('Acme Testing Co.');
    expect(next.address).toBe('1 Test Road, Bangkok');
    expect(next.customerCode).toBe('CM-25001');
  });

  it("contact, phone and email take the record's value when it has one (trimmed)", () => {
    const next = applyPortalCustomer(
      baseForm({ contactName: 'typed', phoneNumber: 'typed', email: 'typed@x.example' }),
      { ...CUSTOMER, contact: '  K. Somchai ', phone: ' 02-000-0000', email: 'qa@acme.example ' }
    );
    expect(next.contactName).toBe('K. Somchai');
    expect(next.phoneNumber).toBe('02-000-0000');
    expect(next.email).toBe('qa@acme.example');
  });

  it('contact, phone and email keep what was typed when the record has none', () => {
    const next = applyPortalCustomer(
      baseForm({ contactName: 'Typed Contact', phoneNumber: '081-111-1111', email: 'typed@x.example' }),
      { ...CUSTOMER, contact: '', phone: '   ', email: '' }
    );
    expect(next.contactName).toBe('Typed Contact');
    expect(next.phoneNumber).toBe('081-111-1111');
    expect(next.email).toBe('typed@x.example');
  });

  it('a blank name or address on the record keeps what was typed (the form leaves it unlocked)', () => {
    const next = applyPortalCustomer(
      baseForm({ customerCompanyName: 'Typed Co.', address: 'Typed address' }),
      { ...CUSTOMER, name: ' ', address: '' }
    );
    expect(next.customerCompanyName).toBe('Typed Co.');
    expect(next.address).toBe('Typed address');
    expect(next.customerCode).toBe('CM-25001');
  });

  it('leaves every other field alone and does not mutate the input', () => {
    const equipment = [{ ...EMPTY_ROW, name: 'Force', serialNumber: 'X' }];
    const form = baseForm({ fax: '02-999', customerReference: 'PO-7', generalRemarks: 'r', equipment });
    const snapshot = JSON.parse(JSON.stringify(form));

    const next = applyPortalCustomer(form, CUSTOMER);

    expect(next.fax).toBe('02-999');
    expect(next.customerReference).toBe('PO-7');
    expect(next.generalRemarks).toBe('r');
    expect(next.equipment).toBe(equipment);
    expect(next.serviceInformation).toBe(form.serviceInformation);
    expect(form).toEqual(snapshot);
  });
});

describe('equipmentFromPortalRow', () => {
  it('copies name, manufacturer, model and serial number; every other field is the default empty string', () => {
    expect(equipmentFromPortalRow(row())).toEqual({
      ...EMPTY_ROW,
      name: 'Force',
      manufacturer: 'Instron',
      model: '5982',
      serialNumber: 'SN-1',
    });
  });

  it('has exactly the default row\'s fields — no calibration date, certificate or due date carried over', () => {
    const item = equipmentFromPortalRow(row());
    expect(Object.keys(item).sort()).toEqual(Object.keys(EMPTY_ROW).sort());
    expect(item.calibrationDate).toBe('');
    expect(item.certificateNumber).toBe('');
  });
});

describe('addPortalRow', () => {
  it('replaces a list that is exactly one untouched row', () => {
    const next = addPortalRow([{ ...EMPTY_ROW }], row());
    expect(next).toEqual([equipmentFromPortalRow(row())]);
  });

  it('treats a whitespace-only row as untouched', () => {
    const next = addPortalRow([{ ...EMPTY_ROW, note: '   ' }], row());
    expect(next).toHaveLength(1);
    expect(next[0].serialNumber).toBe('SN-1');
  });

  it('appends when the single row has anything in it', () => {
    for (const field of ['name', 'note', 'calibrationDate', 'machineLocation'] as const) {
      const start = [{ ...EMPTY_ROW, [field]: 'x' }];
      const next = addPortalRow(start, row());
      expect(next).toHaveLength(2);
      expect(next[0]).toBe(start[0]);
    }
  });

  it('appends when there are two or more rows, even if one is empty', () => {
    const start = [{ ...EMPTY_ROW }, { ...EMPTY_ROW }];
    expect(addPortalRow(start, row())).toHaveLength(3);
  });

  it('an empty list gets the instrument', () => {
    expect(addPortalRow([], row())).toEqual([equipmentFromPortalRow(row())]);
  });

  it('does not add the same instrument twice (serial number + name, case-insensitive, trimmed)', () => {
    const once = addPortalRow([{ ...EMPTY_ROW }], row());
    expect(addPortalRow(once, row())).toBe(once);

    const typed = [{ ...EMPTY_ROW, name: ' force ', serialNumber: 'sn-1 ', manufacturer: 'typed' }];
    expect(addPortalRow(typed, row())).toBe(typed);
  });

  it('adds the same serial number under a different name (one unit, two equipment types)', () => {
    const once = addPortalRow([{ ...EMPTY_ROW }], row());
    const next = addPortalRow(once, row({ equipmentName: 'Extensometer' }));
    expect(next.map((e) => e.name)).toEqual(['Force', 'Extensometer']);
  });

  it('adds the same name under a different serial number', () => {
    const once = addPortalRow([{ ...EMPTY_ROW }], row());
    expect(addPortalRow(once, row({ serialNumber: 'SN-2' }))).toHaveLength(2);
  });

  it('never de-duplicates an instrument without a serial number', () => {
    const once = addPortalRow([{ ...EMPTY_ROW }], row({ serialNumber: '' }));
    const twice = addPortalRow(once, row({ serialNumber: '  ' }));
    expect(twice).toHaveLength(2);
  });

  it('does not mutate the list it is given', () => {
    const start = [{ ...EMPTY_ROW, name: 'Torque', serialNumber: 'T-9' }];
    const snapshot = JSON.parse(JSON.stringify(start));
    addPortalRow(start, row());
    expect(start).toEqual(snapshot);
  });
});

describe('firestore.rules customers block: portal-code pattern', () => {
  // The rule validates a written portalCode with a regex; it must accept
  // exactly the alphabet the app generates codes from (src/utils/portalCode.ts).
  const rules = readFileSync(fileURLToPath(new URL('../../../firestore.rules', import.meta.url)), 'utf8');
  const patterns = [...rules.matchAll(/portalCode\.matches\('([^']+)'\)/g)].map((m) => m[1]);

  it('appears exactly once', () => {
    expect(patterns).toHaveLength(1);
  });

  it('accepts exactly the 32 alphabet characters, 10 of them, nothing else', () => {
    const re = new RegExp(patterns[0]);
    const accepted: string[] = [];
    for (let c = 0; c < 0x250; c++) {
      const ch = String.fromCharCode(c);
      if (re.test(ch.repeat(PORTAL_CODE_LENGTH))) accepted.push(ch);
    }
    expect(accepted.join('')).toBe([...PORTAL_CODE_ALPHABET].sort().join(''));
    expect(re.test('A'.repeat(PORTAL_CODE_LENGTH - 1))).toBe(false);
    expect(re.test('A'.repeat(PORTAL_CODE_LENGTH + 1))).toBe(false);
    expect(re.test('abcdefghjk')).toBe(false); // stored codes are upper case
  });
});
