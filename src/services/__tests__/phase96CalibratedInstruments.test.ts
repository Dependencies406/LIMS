/**
 * Phase 96 — Follow-up "All calibrated" tab, and Completed-only due counts.
 * Task 1: buildEquipmentRows' completedOnly option, instrumentKeyOf and
 * openJobsByInstrument. Task 2: the calibrated-instruments view builder.
 */

import { describe, it, expect } from 'vitest';
import type { Customer, Equipment, Job, JobStatus } from '../../types';
import {
  buildEquipmentRows,
  instrumentKeyOf,
  openJobsByInstrument,
} from '../customerEquipmentHistory';
import type { CustomerInstrument } from '../customerInstrumentList';
import {
  EMPTY_CALIBRATED_FILTER,
  buildCalibratedInstrumentRows,
  calibratedCustomerOptions,
  calibratedTypeOptions,
  filterCalibratedRows,
  sortCalibratedRows,
  type CalibratedInstrumentRow,
} from '../calibratedInstrumentsView';

const TODAY = new Date(2026, 11, 11); // 2026-12-11 local

let seq = 0;

function item(overrides: Partial<Equipment> = {}): Equipment {
  seq += 1;
  return {
    id: `eq-${seq}`,
    name: 'Force',
    manufacturer: 'Acme',
    model: 'M1',
    serialNumber: `SN-${seq}`,
    calibrationPoint: '',
    calibrationMethods: '',
    accessories: '',
    machineLocation: '',
    remark: '',
    ...overrides,
  };
}

function job(overrides: Partial<Job> & { equipment: Equipment[] }): Job {
  seq += 1;
  return {
    id: `doc-${seq}`,
    jobId: `JOB-${seq}`,
    title: 't',
    status: 'Completed' as JobStatus,
    customerCode: 'CM-1',
    customerName: 'Customer One',
    customerContact: '',
    createdAt: new Date(2025, 0, 1),
    updatedAt: new Date(2025, 0, 1),
    createdBy: 'u',
    ...overrides,
  };
}

const OPEN: JobStatus[] = ['Pending', 'Proceeding', 'In Progress', 'Halt'];

describe('Phase 96 Task 1 — buildEquipmentRows completedOnly', () => {
  it('default call still returns a dated item from an In Progress job (unchanged behaviour)', () => {
    const j = job({ status: 'In Progress', equipment: [item({ calibrationDate: '2026-11-01' })] });
    const rows = buildEquipmentRows([j], TODAY);
    expect(rows).toHaveLength(1);
    expect(rows[0].jobDocId).toBe(j.id);
    expect(rows[0].isLatest).toBe(true);
    // An options object without completedOnly is the same as no options.
    expect(buildEquipmentRows([j], TODAY, {})).toEqual(rows);
    expect(buildEquipmentRows([j], TODAY, { completedOnly: false })).toEqual(rows);
  });

  it.each(OPEN)('completedOnly drops a dated item of a %s job', (status) => {
    const j = job({ status, equipment: [item({ calibrationDate: '2026-11-01' })] });
    expect(buildEquipmentRows([j], TODAY)).toHaveLength(1);
    expect(buildEquipmentRows([j], TODAY, { completedOnly: true })).toEqual([]);
  });

  it('completedOnly: the older Completed calibration becomes isLatest when the newer one sits in an open job', () => {
    const done = job({ equipment: [item({ serialNumber: 'S1', calibrationDate: '2025-06-01' })] });
    const open = job({ status: 'In Progress', equipment: [item({ serialNumber: 'S1', calibrationDate: '2026-11-01' })] });

    const all = buildEquipmentRows([done, open], TODAY);
    expect(all.find((r) => r.jobDocId === done.id)!.isLatest).toBe(false);

    const completed = buildEquipmentRows([done, open], TODAY, { completedOnly: true });
    expect(completed).toHaveLength(1);
    expect(completed[0].jobDocId).toBe(done.id);
    expect(completed[0].isLatest).toBe(true);
    expect(completed[0].status).toBe('overdue'); // due 2026-06-01, before TODAY
  });

  it('completedOnly: a Completed item with no date is still returned as a no-date row', () => {
    const j = job({ equipment: [item({ calibrationDate: '' })] });
    const rows = buildEquipmentRows([j], TODAY, { completedOnly: true });
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('no-date');
    expect(rows[0].calibrationDate).toBe('');
  });

  it('completedOnly still skips Void, Superseded and deleted jobs', () => {
    const eq = () => [item({ calibrationDate: '2026-01-01' })];
    const rows = buildEquipmentRows(
      [job({ status: 'Void', equipment: eq() }), job({ status: 'Superseded', equipment: eq() }), job({ isDeleted: true, equipment: eq() })],
      TODAY,
      { completedOnly: true }
    );
    expect(rows).toEqual([]);
  });
});

describe('Phase 96 Task 1 — instrumentKeyOf', () => {
  it('same customer + serial + type -> same key', () => {
    expect(instrumentKeyOf('CM-1', 'A', 'S1', 'Force')).toBe(instrumentKeyOf('CM-1', 'B', 'S1', 'Force'));
    expect(instrumentKeyOf('CM-1', 'A', 'S1', 'Force')).not.toBeNull();
  });

  it('different type (Force vs Speed) -> different key', () => {
    expect(instrumentKeyOf('CM-1', '', 'S1', 'Force')).not.toBe(instrumentKeyOf('CM-1', '', 'S1', 'Speed'));
  });

  it('serial case / space differences -> same key; type case / inner spaces too', () => {
    expect(instrumentKeyOf('CM-1', '', ' ab123 ', 'force  gauge')).toBe(instrumentKeyOf('CM-1', '', 'AB123', 'FORCE GAUGE'));
  });

  it('different customer -> different key; unlinked keys on the typed name', () => {
    expect(instrumentKeyOf('CM-1', '', 'S1', 'Force')).not.toBe(instrumentKeyOf('CM-2', '', 'S1', 'Force'));
    expect(instrumentKeyOf('', ' a co ', 'S1', 'Force')).toBe(instrumentKeyOf('', 'A CO', 'S1', 'Force'));
    expect(instrumentKeyOf('', 'A Co', 'S1', 'Force')).not.toBe(instrumentKeyOf('', 'B Co', 'S1', 'Force'));
  });

  it('empty or blank serial -> null', () => {
    expect(instrumentKeyOf('CM-1', '', '', 'Force')).toBeNull();
    expect(instrumentKeyOf('CM-1', '', '   ', 'Force')).toBeNull();
    expect(instrumentKeyOf('CM-1', '', undefined, 'Force')).toBeNull();
  });
});

describe('Phase 96 Task 1 — openJobsByInstrument', () => {
  it('ignores Completed, Void, Superseded and deleted jobs', () => {
    const mk = (over: Partial<Job>) => job({ ...over, equipment: [item({ serialNumber: 'S1' })] });
    const map = openJobsByInstrument([
      mk({ status: 'Completed' }),
      mk({ status: 'Void' }),
      mk({ status: 'Superseded' }),
      mk({ status: 'In Progress', isDeleted: true }),
    ]);
    expect(map.size).toBe(0);
  });

  it.each(OPEN)('a %s job is open', (status) => {
    const j = job({ status, equipment: [item({ serialNumber: 'S1', name: 'Force' })] });
    const map = openJobsByInstrument([j]);
    expect(map.get(instrumentKeyOf('CM-1', '', 'S1', 'Force')!)).toEqual({ jobDocId: j.id, jobId: j.jobId, status });
  });

  it('picks the newest open job (latest createdAt) for one instrument', () => {
    const older = job({ status: 'Halt', createdAt: new Date(2026, 0, 1), equipment: [item({ serialNumber: 'S1' })] });
    const newer = job({ status: 'Pending', createdAt: new Date(2026, 5, 1), equipment: [item({ serialNumber: ' s1 ' })] });
    for (const order of [[older, newer], [newer, older]]) {
      const map = openJobsByInstrument(order);
      expect(map.size).toBe(1);
      expect(map.get(instrumentKeyOf('CM-1', '', 'S1', 'Force')!)!.jobDocId).toBe(newer.id);
    }
  });

  it('an item with no serial is never matched', () => {
    const map = openJobsByInstrument([job({ status: 'In Progress', equipment: [item({ serialNumber: '' }), item({ serialNumber: '  ' })] })]);
    expect(map.size).toBe(0);
  });

  it('keys match the rows of buildEquipmentRows (same customer + serial + type)', () => {
    const done = job({ equipment: [item({ serialNumber: 'S9', name: 'Speed', calibrationDate: '2026-01-01' })] });
    const open = job({ status: 'Halt', equipment: [item({ serialNumber: 's9', name: 'speed' })] });
    const [row] = buildEquipmentRows([done, open], TODAY, { completedOnly: true });
    const key = instrumentKeyOf(row.customerCode, row.customerName, row.serialNumber, row.equipmentName)!;
    expect(openJobsByInstrument([done, open]).get(key)!.jobDocId).toBe(open.id);
  });
});

// ─── Task 2: the view builder ─────────────────────────────────────────────────

function customer(over: Partial<Customer> = {}): Customer {
  return {
    id: 'CM-1',
    customerCode: 'CM-1',
    name: 'Customer One (doc)',
    contact: 'Doc Contact',
    address: '',
    email: 'doc@example.com',
    phone: '02-000-0000',
    createdAt: new Date(2025, 0, 1),
    updatedAt: new Date(2025, 0, 1),
    ...over,
  };
}

function registered(over: Partial<CustomerInstrument> = {}): CustomerInstrument {
  return {
    id: 'inst-1',
    customerCode: 'CM-1',
    serialNumber: 'S1',
    serialKey: 'S1',
    name: 'UTM 100 kN',
    dossierNo: 'D-1',
    dossierKey: 'D-1',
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

function viewOf(jobs: Job[], customers: Customer[] = [], register: CustomerInstrument[] = []) {
  return buildCalibratedInstrumentRows(
    buildEquipmentRows(jobs, TODAY, { completedOnly: true }),
    customers,
    register,
    openJobsByInstrument(jobs)
  );
}

describe('Phase 96 Task 2 — buildCalibratedInstrumentRows', () => {
  it('one row per latest instrument, with the register machine name and all columns', () => {
    const older = job({ equipment: [item({ serialNumber: 'S1', calibrationDate: '2025-01-10' })] });
    const newer = job({
      certificateNumber: 'CERT-9',
      equipment: [item({ serialNumber: ' s1 ', name: 'Force', manufacturer: 'Instron', model: '5982', calibrationDate: '2026-01-10' })],
    });
    const rows = viewOf([older, newer], [customer()], [registered({ serialKey: 'S1' })]);
    expect(rows).toHaveLength(1);
    const r = rows[0];
    expect(r).toMatchObject({
      customerCode: 'CM-1',
      customerName: 'Customer One',
      calibrationType: 'Force',
      machineName: 'UTM 100 kN',
      manufacturer: 'Instron',
      model: '5982',
      serialNumber: ' s1 ',
      certificateNumber: 'CERT-9',
      calibrationDate: '2026-01-10',
      dueDate: '2027-01-10',
      jobDocId: newer.id,
      jobId: newer.jobId,
      openJob: null,
      noDate: false,
    });
  });

  it('machine name is empty when the instrument is not registered, or the job is unlinked', () => {
    const reg = [registered({ customerCode: 'CM-1', serialKey: 'S1' })];
    expect(viewOf([job({ equipment: [item({ serialNumber: 'S2', calibrationDate: '2026-01-01' })] })], [], reg)[0].machineName).toBe('');
    expect(
      viewOf([job({ customerCode: '', customerName: 'Walk-in', equipment: [item({ serialNumber: 'S1', calibrationDate: '2026-01-01' })] })], [], reg)[0]
        .machineName
    ).toBe('');
    // A different customer with the same serial does not match.
    expect(
      viewOf([job({ customerCode: 'CM-2', equipment: [item({ serialNumber: 'S1', calibrationDate: '2026-01-01' })] })], [], reg)[0].machineName
    ).toBe('');
  });

  it('contact, phone and email: the customer document first, else the job value', () => {
    const j = job({
      customerContact: 'Job Contact',
      customerPhone: '081-111-1111',
      customerEmail: 'job@example.com',
      equipment: [item({ calibrationDate: '2026-01-01' })],
    });
    const fromDoc = viewOf([j], [customer()])[0];
    expect([fromDoc.contact, fromDoc.phone, fromDoc.email]).toEqual(['Doc Contact', '02-000-0000', 'doc@example.com']);
    const fromJob = viewOf([j], [customer({ contact: ' ', phone: '', email: undefined })])[0];
    expect([fromJob.contact, fromJob.phone, fromJob.email]).toEqual(['Job Contact', '081-111-1111', 'job@example.com']);
    const noCustomerDoc = viewOf([j], [])[0];
    expect(noCustomerDoc.contact).toBe('Job Contact');
  });

  it('a job that is not Completed adds no row; its instrument carries the open job instead', () => {
    const done = job({ equipment: [item({ serialNumber: 'S1', calibrationDate: '2025-06-01' })] });
    const halt = job({ status: 'Halt', equipment: [item({ serialNumber: 'S1', calibrationDate: '2026-11-01' })] });
    const inProgressOnly = job({ status: 'In Progress', equipment: [item({ serialNumber: 'S7', calibrationDate: '2026-11-01' })] });
    const rows = viewOf([done, halt, inProgressOnly]);
    expect(rows).toHaveLength(1);
    expect(rows[0].jobDocId).toBe(done.id);
    expect(rows[0].openJob).toEqual({ jobDocId: halt.id, jobId: halt.jobId, status: 'Halt' });
  });

  it('a Completed item with no date is a noDate row', () => {
    const rows = viewOf([job({ equipment: [item({ calibrationDate: '' })] })]);
    expect(rows).toHaveLength(1);
    expect(rows[0].noDate).toBe(true);
    expect(rows[0].dueDate).toBe('');
  });

  it('an unlinked job is shown with its typed customer name', () => {
    const rows = viewOf([job({ customerCode: '', customerName: 'Walk-in Co', equipment: [item({ calibrationDate: '2026-01-01' })] })]);
    expect(rows[0].customerCode).toBe('');
    expect(rows[0].customerName).toBe('Walk-in Co');
  });
});

function vrow(over: Partial<CalibratedInstrumentRow>): CalibratedInstrumentRow {
  return {
    key: Math.random().toString(),
    customerCode: 'CM-1',
    customerName: 'One',
    calibrationType: 'Force',
    machineName: '',
    manufacturer: '',
    model: '',
    serialNumber: 'S1',
    certificateNumber: '',
    calibrationDate: '2026-01-01',
    dueDate: '2027-01-01',
    contact: '',
    phone: '',
    email: '',
    jobDocId: 'd',
    jobId: 'J',
    openJob: null,
    noDate: false,
    ...over,
  };
}

describe('Phase 96 Task 2 — filter', () => {
  const rows = [
    vrow({ customerCode: 'CM-1', customerName: 'Alpha Co', calibrationType: 'Force', machineName: 'UTM big', serialNumber: 'A1', certificateNumber: 'C-100', dueDate: '2027-01-15' }),
    vrow({ customerCode: 'CM-2', customerName: 'Beta Co', calibrationType: 'Speed', manufacturer: 'Instron', model: 'X9', serialNumber: 'B1', dueDate: '2027-03-01' }),
    vrow({ customerCode: '', customerName: 'Walk-in', calibrationType: 'Force', serialNumber: 'W1', dueDate: '2027-02-28' }),
    vrow({ customerCode: 'CM-1', calibrationType: 'Force', serialNumber: 'N1', calibrationDate: '', dueDate: '', noDate: true }),
  ];
  const f = (over: Partial<typeof EMPTY_CALIBRATED_FILTER>) => filterCalibratedRows(rows, { ...EMPTY_CALIBRATED_FILTER, ...over });

  it('empty filter keeps everything', () => {
    expect(f({})).toHaveLength(4);
  });

  it('search is a case-insensitive contains over the eight fields', () => {
    expect(f({ search: 'alpha' }).map((r) => r.serialNumber)).toEqual(['A1']);
    expect(f({ search: 'utm' }).map((r) => r.serialNumber)).toEqual(['A1']);
    expect(f({ search: 'instron' }).map((r) => r.serialNumber)).toEqual(['B1']);
    expect(f({ search: 'x9' }).map((r) => r.serialNumber)).toEqual(['B1']);
    expect(f({ search: 'c-100' }).map((r) => r.serialNumber)).toEqual(['A1']);
    expect(f({ search: 'cm-2' }).map((r) => r.serialNumber)).toEqual(['B1']);
    expect(f({ search: 'SPEED' }).map((r) => r.serialNumber)).toEqual(['B1']);
    expect(f({ search: 'w1' }).map((r) => r.serialNumber)).toEqual(['W1']);
    expect(f({ search: 'nothing-here' })).toEqual([]);
  });

  it('customer and calibration type', () => {
    expect(f({ customerCode: 'CM-1' }).map((r) => r.serialNumber)).toEqual(['A1', 'N1']);
    expect(f({ calibrationType: 'Force' }).map((r) => r.serialNumber)).toEqual(['A1', 'W1', 'N1']);
  });

  it('due month range is inclusive, either end optional, and drops no-date rows', () => {
    expect(f({ dueFrom: '2027-02' }).map((r) => r.serialNumber)).toEqual(['B1', 'W1']);
    expect(f({ dueTo: '2027-02' }).map((r) => r.serialNumber)).toEqual(['A1', 'W1']);
    expect(f({ dueFrom: '2027-01', dueTo: '2027-01' }).map((r) => r.serialNumber)).toEqual(['A1']);
    expect(f({ dueFrom: '2027-04' })).toEqual([]);
  });

  it('options: linked customers sorted by code; distinct types sorted', () => {
    expect(calibratedCustomerOptions(rows)).toEqual([
      { customerCode: 'CM-1', customerName: 'Alpha Co' },
      { customerCode: 'CM-2', customerName: 'Beta Co' },
    ]);
    expect(calibratedTypeOptions(rows)).toEqual(['Force', 'Speed']);
  });
});

describe('Phase 96 Task 2 — sort', () => {
  const rows = [
    vrow({ customerCode: 'CM-2', serialNumber: 'B', calibrationDate: '2026-03-01', dueDate: '2027-03-01' }),
    vrow({ customerCode: 'CM-1', serialNumber: 'Z', calibrationDate: '', dueDate: '', noDate: true }),
    vrow({ customerCode: 'CM-1', serialNumber: 'A', calibrationDate: '2026-05-01', dueDate: '2027-05-01' }),
    vrow({ customerCode: 'CM-1', serialNumber: 'C', calibrationDate: '2026-03-01', dueDate: '2027-03-01' }),
    vrow({ customerCode: 'CM-0', serialNumber: 'Y', calibrationDate: '', dueDate: '', noDate: true }),
  ];
  const serials = (list: CalibratedInstrumentRow[]) => list.map((r) => r.serialNumber);

  it('default: calibration date newest first; ties by customer code then serial; no-date last', () => {
    expect(serials(sortCalibratedRows(rows))).toEqual(['A', 'C', 'B', 'Y', 'Z']);
  });

  it('ascending keeps no-date rows last', () => {
    expect(serials(sortCalibratedRows(rows, 'calibrationDate', 'asc'))).toEqual(['C', 'B', 'A', 'Y', 'Z']);
  });

  it('by next due date, both directions', () => {
    expect(serials(sortCalibratedRows(rows, 'dueDate', 'asc'))).toEqual(['C', 'B', 'A', 'Y', 'Z']);
    expect(serials(sortCalibratedRows(rows, 'dueDate', 'desc'))).toEqual(['A', 'C', 'B', 'Y', 'Z']);
  });

  it('does not change the input array', () => {
    const before = serials(rows);
    sortCalibratedRows(rows, 'dueDate', 'asc');
    expect(serials(rows)).toEqual(before);
  });
});
