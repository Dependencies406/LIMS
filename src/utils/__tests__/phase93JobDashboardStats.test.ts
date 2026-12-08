/**
 * Phase 93 — computeJobDashboardStats (Jobs page "Overview" tab).
 *
 * Every expected number below is counted by hand from the fixture next to it,
 * not computed by the code under test.
 */

import { describe, it, expect } from 'vitest';
import type { Equipment, Job, User } from '../../types';
import { computeJobDashboardStats, type JobDashboardInput } from '../jobDashboardStats';

let seq = 0;
const makeJob = (over: Partial<Job> = {}): Job => {
  seq += 1;
  return {
    id: `job-${seq}`,
    jobId: `SCS-CAL-${String(26000 + seq)}`,
    title: `Job ${seq}`,
    status: 'Pending',
    customerCode: 'C01',
    customerContact: '',
    equipment: [],
    createdAt: new Date(2026, 0, 1),
    updatedAt: new Date(2026, 0, 1),
    createdBy: 'test',
    ...over,
  } as Job;
};

const item = (equipmentTypeId?: string): Equipment =>
  ({ id: `item-${(seq += 1)}`, name: '', equipmentTypeId }) as Equipment;

const makeUser = (over: Partial<User>): User =>
  ({ uid: 'x', email: '', firstName: '', lastName: '', displayName: '', role: 'staff', ...over }) as User;

const TODAY = new Date(2026, 0, 15); // local 2026-01-15

const run = (over: Partial<JobDashboardInput>) =>
  computeJobDashboardStats({
    jobs: [],
    customers: [],
    users: [],
    equipmentTypes: [],
    today: TODAY,
    ...over,
  });

describe('Phase 93 computeJobDashboardStats', () => {
  it('a/g: Void and Superseded are excluded from every section', () => {
    const users = [makeUser({ uid: 'uid-1', firstName: 'Anan', lastName: 'Dee' })];
    const types = [{ id: 't-utm', name: 'UTM', isActive: true }];
    const customers = [{ customerCode: 'C01', name: 'Alpha Co' }, { customerCode: 'C02', name: 'Beta Co' }];
    const jobs = [
      makeJob({ status: 'Void', assignedStaff: 'uid-1', customerCode: 'C02', startDate: '2026-01-02', equipment: [item('t-utm'), item('t-utm')] }),
      makeJob({ status: 'Superseded', assignedStaff: 'uid-1', customerCode: 'C02', startDate: '2026-01-03', equipment: [item('t-utm')] }),
      makeJob({ status: 'Pending', assignedStaff: 'uid-1', customerCode: 'C01', startDate: '2026-01-04', equipment: [item('t-utm')] }),
    ];
    const s = run({ jobs, users, equipmentTypes: types, customers });

    expect(s.totals).toEqual({ countedJobs: 1, excludedCount: 2, totalItems: 1, totalInstruments: 1 });
    expect(s.byStatus.map((r) => [r.label, r.count])).toEqual([
      ['Pending', 1], ['Proceeding', 0], ['In Progress', 0], ['Completed', 0], ['Halt', 0],
    ]);
    expect(s.byStaff).toEqual([{ key: 'uid-1', label: 'Anan Dee', count: 1, open: 1 }]);
    expect(s.byMonth.rows.find((r) => r.key === '2026-01')?.count).toBe(1);
    expect(s.byMonth.earlier + s.byMonth.later + s.byMonth.noReceivedDate).toBe(0);
    expect(s.byCustomer).toEqual([{ key: 'C01', label: 'Alpha Co', count: 1 }]);
    expect(s.byEquipmentType).toEqual([{ key: 't-utm', label: 'UTM', count: 1, instruments: 1 }]);
  });

  it('b: fixed status order, zeros kept, unexpected status -> Other, rows sum to the counted total', () => {
    const jobs = [
      makeJob({ status: 'Pending' }),
      makeJob({ status: 'Pending' }),
      makeJob({ status: 'Proceeding' }),
      makeJob({ status: 'Completed' }),
      makeJob({ status: 'Completed' }),
      makeJob({ status: 'Completed' }),
      makeJob({ status: 'Halt' }),
      makeJob({ status: 'Cancelled' as Job['status'] }),
      makeJob({ status: 'Void' }),
    ];
    const s = run({ jobs });
    expect(s.byStatus.map((r) => [r.label, r.count])).toEqual([
      ['Pending', 2], ['Proceeding', 1], ['In Progress', 0], ['Completed', 3], ['Halt', 1], ['Other', 1],
    ]);
    expect(s.totals.countedJobs).toBe(8);
    expect(s.totals.excludedCount).toBe(1);
    const sum = s.byStatus.reduce((acc, r) => acc + r.count, 0);
    expect(sum).toBe(8);
  });

  it('b: no Other row when every status is a known one', () => {
    const s = run({ jobs: [makeJob({ status: 'In Progress' })] });
    expect(s.byStatus.map((r) => r.label)).toEqual(['Pending', 'Proceeding', 'In Progress', 'Completed', 'Halt']);
    expect(s.byStatus[2].count).toBe(1);
  });

  it('c: uid and legacy display name of one user land in ONE row; labels; sort; Unassigned last', () => {
    const users = [
      makeUser({ uid: 'uid-1', firstName: 'Somchai', lastName: 'Jaidee', displayName: 'SJ', email: 'sj@lab.test' }),
      makeUser({ uid: 'uid-2', displayName: 'Lab Tech', email: 'lt@lab.test' }),
      makeUser({ uid: 'uid-3', email: 'e@lab.test' }),
    ];
    const jobs = [
      makeJob({ assignedStaff: 'uid-1', status: 'Completed' }),
      makeJob({ assignedStaff: 'Somchai Jaidee', status: 'Pending' }), // legacy display name
      makeJob({ assignedStaff: ' uid-1 ', status: 'In Progress' }),
      makeJob({ assignedStaff: 'uid-2', status: 'Completed' }),
      makeJob({ assignedStaff: 'uid-3', status: 'Halt' }),
      makeJob({ assignedStaff: 'Ghost Person', status: 'Pending' }), // no matching user
      makeJob({ assignedStaff: 'Ghost Person', status: 'Completed' }),
      makeJob({ assignedStaff: 'Ghost Person', status: 'Proceeding' }),
      makeJob({ assignedStaff: '' }),
      makeJob({ assignedStaff: undefined, status: 'Completed' }),
      makeJob({ assignedStaff: '   ' }),
      makeJob({ assignedStaff: 'uid-1', status: 'Superseded' }), // not counted
    ];
    const s = run({ jobs, users });
    expect(s.byStaff).toEqual([
      { key: 'Ghost Person', label: 'Ghost Person', count: 3, open: 2 },
      { key: 'uid-1', label: 'Somchai Jaidee', count: 3, open: 2 },
      { key: 'uid-3', label: 'e@lab.test', count: 1, open: 1 },
      { key: 'uid-2', label: 'Lab Tech', count: 1, open: 0 },
      { key: '__unassigned__', label: 'Unassigned', count: 3, open: 2 },
    ]);
  });

  it('c: without users the raw value is the label', () => {
    const s = run({ jobs: [makeJob({ assignedStaff: 'uid-9' })] });
    expect(s.byStaff).toEqual([{ key: 'uid-9', label: 'uid-9', count: 1, open: 1 }]);
  });

  it('d: 12-month window across a year boundary with Earlier / Later / no received date; all sum to the total', () => {
    const jobs = [
      makeJob({ startDate: '2025-02-01' }), // first month of the window
      makeJob({ startDate: '2025-01-31' }), // Earlier
      makeJob({ startDate: '2024-12-31' }), // Earlier
      makeJob({ startDate: '2025-12-15' }),
      makeJob({ startDate: '2025-12-31' }),
      makeJob({ startDate: '2026-01-31' }), // today's month
      makeJob({ startDate: '2026-02-01' }), // Later
      makeJob({ startDate: undefined }), // no received date
      makeJob({ startDate: '' }), // no received date
      makeJob({ startDate: '15/01/2026' }), // invalid -> no received date
      makeJob({ startDate: '2026-01-15T00:00' }), // not yyyy-mm-dd -> no received date
      makeJob({ startDate: '2026-01-10', status: 'Void' }), // not counted
    ];
    const s = run({ jobs });
    expect(s.byMonth.rows.map((r) => r.key)).toEqual([
      '2025-02', '2025-03', '2025-04', '2025-05', '2025-06', '2025-07',
      '2025-08', '2025-09', '2025-10', '2025-11', '2025-12', '2026-01',
    ]);
    expect(s.byMonth.rows[0].label).toBe('Feb 2025');
    expect(s.byMonth.rows[11].label).toBe('Jan 2026');
    expect(s.byMonth.rows.map((r) => r.count)).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1]);
    expect(s.byMonth.earlier).toBe(2);
    expect(s.byMonth.later).toBe(1);
    expect(s.byMonth.noReceivedDate).toBe(4);
    expect(s.totals.countedJobs).toBe(11);
    const sum =
      s.byMonth.rows.reduce((acc, r) => acc + r.count, 0) +
      s.byMonth.earlier + s.byMonth.later + s.byMonth.noReceivedDate;
    expect(sum).toBe(11);
  });

  it('d: window inside one year (today = 2026-12-07)', () => {
    const s = run({ jobs: [], today: new Date(2026, 11, 7) });
    expect(s.byMonth.rows[0].key).toBe('2026-01');
    expect(s.byMonth.rows[11].key).toBe('2026-12');
    expect(s.byMonth.rows.every((r) => r.count === 0)).toBe(true);
  });

  it('e: 11 customers -> 10 rows + "Others (1 customer)"; name from the customer list, else the code', () => {
    const customers = [
      { customerCode: 'C01', name: 'Alpha Co' },
      { customerCode: 'C02', name: 'Beta Co' },
      { customerCode: 'C03', name: 'Cust 03' },
      { customerCode: 'C04', name: 'Cust 04' },
      // C05 has no customer document -> label is the code
      { customerCode: 'C06', name: 'Cust 06' },
      { customerCode: 'C07', name: 'Cust 07' },
      { customerCode: 'C08', name: 'Cust 08' },
      { customerCode: 'C09', name: 'Cust 09' },
      { customerCode: 'C10', name: 'Cust 10' },
      { customerCode: 'C11', name: 'Cust 11' },
    ];
    const jobs = [
      makeJob({ customerCode: 'C01' }), makeJob({ customerCode: 'C01' }), makeJob({ customerCode: 'C01' }),
      makeJob({ customerCode: 'C02' }), makeJob({ customerCode: 'C02' }),
      makeJob({ customerCode: 'C03' }), makeJob({ customerCode: 'C04' }), makeJob({ customerCode: 'C05' }),
      makeJob({ customerCode: 'C06' }), makeJob({ customerCode: 'C07' }), makeJob({ customerCode: 'C08' }),
      makeJob({ customerCode: 'C09' }), makeJob({ customerCode: 'C10' }), makeJob({ customerCode: 'C11' }),
      makeJob({ customerCode: 'C11', status: 'Void' }), // not counted
    ];
    const s = run({ jobs, customers });
    expect(s.byCustomer.map((r) => [r.label, r.count])).toEqual([
      ['Alpha Co', 3],
      ['Beta Co', 2],
      ['C05', 1],
      ['Cust 03', 1],
      ['Cust 04', 1],
      ['Cust 06', 1],
      ['Cust 07', 1],
      ['Cust 08', 1],
      ['Cust 09', 1],
      ['Cust 10', 1],
      ['Others (1 customer)', 1],
    ]);
  });

  it('e: exactly 10 customers -> no Others row; plural wording for more than one', () => {
    const ten = Array.from({ length: 10 }, (_, i) => makeJob({ customerCode: `K${i + 10}` }));
    expect(run({ jobs: ten }).byCustomer).toHaveLength(10);
    const twelve = Array.from({ length: 12 }, (_, i) => makeJob({ customerCode: `K${i + 10}` }));
    const s = run({ jobs: twelve });
    expect(s.byCustomer).toHaveLength(11);
    expect(s.byCustomer[10]).toEqual({ key: '__others__', label: 'Others (2 customers)', count: 2 });
  });

  it('f: items per equipment type from the data only; unknown id; no type; no equipment array; Type not set last', () => {
    const types = [
      { id: 't-utm', name: 'UTM', isActive: true },
      { id: 't-force', name: 'Force Gauge', isActive: true },
      { id: 't-unused', name: 'Unused Type', isActive: true },
    ];
    const noArray = makeJob();
    (noArray as unknown as { equipment: unknown }).equipment = undefined;
    const jobs = [
      makeJob({ equipment: [item('t-utm'), item('t-utm'), item('t-force')] }),
      makeJob({ equipment: [item('t-force'), item(undefined), item(''), item('t-gone')] }),
      noArray,
      makeJob({ equipment: [] }),
      makeJob({ status: 'Void', equipment: [item('t-utm'), item(undefined)] }), // not counted
    ];
    const s = run({ jobs, equipmentTypes: types });
    expect(s.byEquipmentType).toEqual([
      { key: 't-force', label: 'Force Gauge', count: 2, instruments: 2 },
      { key: 't-utm', label: 'UTM', count: 2, instruments: 2 },
      { key: 't-gone', label: 'Unknown type (t-gone)', count: 1, instruments: 1 },
      { key: '__type_not_set__', label: 'Type not set', count: 2, instruments: 2 },
    ]);
    expect(s.totals.totalItems).toBe(7);
    expect(s.totals.countedJobs).toBe(4);
  });

  it('f: without equipment types every typed item shows as Unknown type', () => {
    const s = run({ jobs: [makeJob({ equipment: [item('t-utm')] })] });
    expect(s.byEquipmentType).toEqual([{ key: 't-utm', label: 'Unknown type (t-utm)', count: 1, instruments: 1 }]);
  });

  it('no jobs: zero totals, five zero status rows, 12 zero months, empty lists', () => {
    const s = run({});
    expect(s.totals).toEqual({ countedJobs: 0, excludedCount: 0, totalItems: 0, totalInstruments: 0 });
    expect(s.byStatus).toHaveLength(5);
    expect(s.byStatus.every((r) => r.count === 0)).toBe(true);
    expect(s.byMonth.rows).toHaveLength(12);
    expect(s.byStaff).toEqual([]);
    expect(s.byCustomer).toEqual([]);
    expect(s.byEquipmentType).toEqual([]);
  });
});

// ─── Phase 93 correction: name fallback (like record creation) + unique instruments ───

const eq = (over: Partial<Equipment>): Equipment =>
  ({ id: `item-${(seq += 1)}`, name: '', ...over }) as Equipment;

describe('Phase 93 correction — equipment type by id, then by exact active name', () => {
  it('id wins; exact active name joins the id row; inactive / case / untrimmed type name -> name-only; blank -> Type not set; row order', () => {
    const types = [
      { id: 't-utm', name: 'Universal Testing Machine', isActive: true },
      { id: 't-force', name: 'Force Gauge', isActive: true },
      { id: 't-ext', name: 'Extensometer', isActive: false },
      { id: 't-sp', name: 'Spaced ', isActive: true }, // type name ends with a space: not trimmed
    ];
    const jobs = [
      makeJob({
        customerCode: 'C01',
        equipment: [
          eq({ equipmentTypeId: 't-utm', serialNumber: 'S1' }), // 1 id
          eq({ name: 'Universal Testing Machine', serialNumber: 'S2' }), // 2 exact active name -> t-utm
          eq({ name: '  Universal Testing Machine ', serialNumber: 'S3' }), // 3 item name trimmed -> t-utm
          eq({ equipmentTypeId: 't-force', name: 'Universal Testing Machine', serialNumber: 'S4' }), // 4 id wins -> t-force
          eq({ name: 'Extensometer', serialNumber: 'S5' }), // 5 inactive type -> name only
          eq({ equipmentTypeId: 't-ext', serialNumber: 'S6' }), // 6 id of an inactive type -> its name
          eq({ name: 'universal testing machine', serialNumber: 'S7' }), // 7 case differs -> name only
          eq({ name: 'Spaced', serialNumber: 'S8' }), // 8 'Spaced' !== 'Spaced ' -> name only
          eq({ name: '   ', serialNumber: 'S9' }), // 9 blank name, no id -> Type not set
          eq({ serialNumber: 'S10' }), // 10 no name, no id -> Type not set
          eq({ name: 'Extensometer', serialNumber: 'S11' }), // 11 name only (2nd)
          eq({ equipmentTypeId: '  ', name: 'Universal Testing Machine', serialNumber: 'S12' }), // 12 blank id -> by name -> t-utm
        ],
      }),
    ];
    const s = run({ jobs, equipmentTypes: types });
    expect(s.byEquipmentType).toEqual([
      { key: 't-utm', label: 'Universal Testing Machine', count: 4, instruments: 4 }, // items 1, 2, 3, 12
      { key: 't-ext', label: 'Extensometer', count: 1, instruments: 1 }, // item 6
      { key: 't-force', label: 'Force Gauge', count: 1, instruments: 1 }, // item 4
      { key: 'name:Extensometer', label: 'Extensometer (name only)', count: 2, instruments: 2 }, // items 5, 11
      { key: 'name:Spaced', label: 'Spaced (name only)', count: 1, instruments: 1 }, // item 8
      { key: 'name:universal testing machine', label: 'universal testing machine (name only)', count: 1, instruments: 1 }, // item 7
      { key: '__type_not_set__', label: 'Type not set', count: 2, instruments: 2 }, // items 9, 10
    ]);
    expect(s.totals.totalItems).toBe(12);
    expect(s.totals.totalInstruments).toBe(12);
    // rows add up to the items card: 4 + 1 + 1 + 2 + 1 + 1 + 2
    expect(s.byEquipmentType.reduce((acc, r) => acc + r.count, 0)).toBe(12);
  });

  it('two types with the same name: the first one in input order; an inactive first one is skipped', () => {
    const types = [
      { id: 't-z', name: 'Dup', isActive: true },
      { id: 't-a', name: 'Dup', isActive: true },
      { id: 't-in', name: 'Dup2', isActive: false },
      { id: 't-act', name: 'Dup2', isActive: true },
    ];
    const jobs = [makeJob({ equipment: [eq({ name: 'Dup', serialNumber: 'A' }), eq({ name: 'Dup2', serialNumber: 'B' })] })];
    const s = run({ jobs, equipmentTypes: types });
    expect(s.byEquipmentType).toEqual([
      { key: 't-z', label: 'Dup', count: 1, instruments: 1 },
      { key: 't-act', label: 'Dup2', count: 1, instruments: 1 },
    ]);
  });
});

describe('Phase 93 correction — unique instruments (customer + serial number)', () => {
  const types = [
    { id: 't-utm', name: 'UTM', isActive: true },
    { id: 't-ext', name: 'Extensometer', isActive: true },
  ];

  it('same customer + same serial in 3 jobs -> 3 items, 1 instrument', () => {
    const jobs = [1, 2, 3].map(() =>
      makeJob({ customerCode: 'C01', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: 'SN-1' })] }),
    );
    const s = run({ jobs, equipmentTypes: types });
    expect(s.byEquipmentType).toEqual([{ key: 't-utm', label: 'UTM', count: 3, instruments: 1 }]);
    expect(s.totals).toMatchObject({ totalItems: 3, totalInstruments: 1 });
  });

  it('serial case / spaces, two customers, empty serials, unlinked customers by name, one unit typed twice', () => {
    const jobs = [
      makeJob({ customerCode: 'C01', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: 'SN-1' })] }), // A
      makeJob({ customerCode: 'C01', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: ' sn-1 ' })] }), // A (case/spaces)
      makeJob({
        customerCode: 'C01',
        equipment: [
          eq({ equipmentTypeId: 't-utm', serialNumber: 'SN-1' }), // A
          eq({ equipmentTypeId: 't-ext', serialNumber: 'SN-1' }), // A again, typed as Extensometer
        ],
      }),
      makeJob({ customerCode: 'C02', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: 'SN-1' })] }), // B (other customer)
      makeJob({
        customerCode: 'C01',
        equipment: [
          eq({ equipmentTypeId: 't-utm', serialNumber: '' }), // C (empty serial: its own)
          eq({ equipmentTypeId: 't-utm' }), // D (no serial: its own)
        ],
      }),
      makeJob({ customerCode: '', customerName: 'Walk-in Shop ', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: 'X9' })] }), // E
      makeJob({ customerCode: '  ', customerName: 'walk-in shop', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: 'x9' })] }), // E (same name)
      makeJob({ customerCode: '', customerName: 'Other Shop', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: 'X9' })] }), // F
      makeJob({ customerCode: 'C03', status: 'Void', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: 'Z' })] }), // not counted
    ];
    const s = run({ jobs, equipmentTypes: types });
    expect(s.byEquipmentType).toEqual([
      { key: 't-utm', label: 'UTM', count: 9, instruments: 6 }, // A B C D E F
      { key: 't-ext', label: 'Extensometer', count: 1, instruments: 1 }, // A
    ]);
    expect(s.totals.totalItems).toBe(10);
    expect(s.totals.totalInstruments).toBe(6); // A (UTM + Extensometer) counted once
  });
});
