import { describe, it, expect } from 'vitest';
import type { Equipment, Job, JobStatus } from '../../types';
import {
  buildEquipmentRows,
  serialKeyOf,
  summarize,
  summarizeByCustomer,
  summarizeMachines,
  summarizeMachinesByCustomer,
} from '../customerEquipmentHistory';
import {
  buildInstrumentList,
  missingRequiredFields,
  type CustomerInstrument,
} from '../customerInstrumentList';

const TODAY = new Date(2026, 10, 3); // 2026-11-03 local

let seq = 0;

function item(overrides: Partial<Equipment> = {}): Equipment {
  seq += 1;
  return {
    id: `eq-${seq}`,
    name: 'Force',
    manufacturer: 'Instron',
    model: '5982',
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
    customerName: 'Acme',
    customerContact: '',
    createdAt: new Date(2025, 0, 1),
    updatedAt: new Date(2025, 0, 1),
    createdBy: 'u',
    ...overrides,
  };
}

function stored(overrides: Partial<CustomerInstrument> = {}): CustomerInstrument {
  return {
    id: 'inst-1',
    customerCode: 'CM-1',
    serialNumber: 'UTM-1',
    serialKey: 'UTM-1',
    name: 'Universal Testing Machine',
    dossierNo: 'D-001',
    dossierKey: 'D-001',
    assetTag: 'AT-9',
    manufacturer: 'Shimadzu',
    model: 'AG-X',
    type: 'BT-2TXM',
    location: 'Lab 2',
    softwareName: 'Trapezium',
    softwareVersion: '2.1',
    ...overrides,
  };
}

/** UTM-1: Force cal 2024-06-01 (recalibrated) and 2025-06-01 (overdue), Crosshead Speed 2026-06-01 (not due). */
function utmJobs(): Job[] {
  return [
    job({ equipment: [item({ serialNumber: 'UTM-1', calibrationDate: '2024-06-01', assetTag: 'OLD', machineLocation: 'Old lab' })] }),
    job({ equipment: [item({ serialNumber: 'UTM-1', calibrationDate: '2025-06-01' })] }),
    job({
      equipment: [
        item({
          name: 'Crosshead Speed',
          serialNumber: 'UTM-1',
          calibrationDate: '2026-06-01',
          manufacturer: 'Shimadzu',
          model: 'AG-X',
          assetTag: 'AT-1',
          machineLocation: 'Lab 1',
        }),
      ],
    }),
  ];
}

describe('phase 68 customer instruments', () => {
  it('1: Force overdue + Crosshead Speed not-due on one serial -> one item, overdue, Force due date', () => {
    const rows = buildEquipmentRows(utmJobs(), TODAY);
    const { items, noSerialRows } = buildInstrumentList('CM-1', rows, []);
    expect(items).toHaveLength(1);
    const it0 = items[0];
    expect(it0.serialKey).toBe('UTM-1');
    expect(it0.instrument).toBeNull();
    expect(it0.status).toBe('overdue');
    expect(it0.nextDueDate).toBe('2026-06-01');
    expect(it0.calibrationTypes).toEqual(['Crosshead Speed', 'Force']);
    expect(it0.latestRows).toHaveLength(2);
    expect(it0.historyRows.map((r) => r.calibrationDate)).toEqual(['2026-06-01', '2025-06-01', '2024-06-01']);
    expect(it0.historyRows[2].status).toBe('recalibrated');
    // Display comes from the newest calibration (Crosshead Speed, 2026-06-01).
    expect(it0.display.name).toBe('Crosshead Speed');
    expect(it0.display.manufacturer).toBe('Shimadzu');
    expect(it0.display.model).toBe('AG-X');
    expect(it0.display.assetTag).toBe('AT-1');
    expect(it0.display.location).toBe('Lab 1');
    expect(it0.display.dossierNo).toBe('');
    expect(noSerialRows).toEqual([]);
  });

  it('2: " ab123 " and "AB123" are one item; serialKeyOf equals the row grouping key', () => {
    const rows = buildEquipmentRows(
      [
        job({ equipment: [item({ serialNumber: ' ab123 ', calibrationDate: '2026-01-10' })] }),
        job({ equipment: [item({ name: 'Extensometer', serialNumber: 'AB123', calibrationDate: '2026-02-10' })] }),
      ],
      TODAY
    );
    // Different types, so both rows stay latest in buildEquipmentRows; the register still shows one instrument.
    const { items } = buildInstrumentList('CM-1', rows, []);
    expect(items).toHaveLength(1);
    expect(items[0].serialKey).toBe('AB123');
    expect(serialKeyOf(' ab123 ')).toBe('AB123');
    expect(serialKeyOf(undefined)).toBe('');
    expect(serialKeyOf(42)).toBe('');

    // The key buildEquipmentRows groups on: the same type with ' ab123 ' and 'AB123' is one group.
    const grouped = buildEquipmentRows(
      [
        job({ equipment: [item({ serialNumber: ' ab123 ', calibrationDate: '2025-01-10' })] }),
        job({ equipment: [item({ serialNumber: 'AB123', calibrationDate: '2026-01-10' })] }),
      ],
      TODAY
    );
    expect(grouped.filter((r) => r.isLatest)).toHaveLength(1);
    expect(new Set(grouped.map((r) => serialKeyOf(r.serialNumber)))).toEqual(new Set(['AB123']));
  });

  it('3: a stored instrument overrides job values; a stored one without rows is listed as no-date', () => {
    const rows = buildEquipmentRows(utmJobs(), TODAY);
    const { items } = buildInstrumentList('CM-1', rows, [
      stored(),
      stored({ id: 'inst-2', serialNumber: 'zz-9', serialKey: 'ZZ-9', name: 'Hardness Tester', dossierNo: 'D-002', dossierKey: 'D-002' }),
    ]);
    expect(items.map((i) => i.serialKey)).toEqual(['ZZ-9', 'UTM-1']); // sorted by display name
    const utm = items.find((i) => i.serialKey === 'UTM-1')!;
    expect(utm.instrument?.id).toBe('inst-1');
    expect(utm.display.name).toBe('Universal Testing Machine');
    expect(utm.display.location).toBe('Lab 2');
    expect(utm.display.assetTag).toBe('AT-9');
    expect(utm.status).toBe('overdue');
    const lonely = items.find((i) => i.serialKey === 'ZZ-9')!;
    expect(lonely.latestRows).toEqual([]);
    expect(lonely.historyRows).toEqual([]);
    expect(lonely.status).toBe('no-date');
    expect(lonely.nextDueDate).toBe('');
    expect(lonely.calibrationTypes).toEqual([]);
  });

  it('4: an unsaved item misses Dossier No.; a fully filled stored one misses nothing', () => {
    const rows = buildEquipmentRows(
      [job({ equipment: [item({ serialNumber: 'S-1', calibrationDate: '2026-01-10', machineLocation: 'Lab 1' })] })],
      TODAY
    );
    const unsaved = buildInstrumentList('CM-1', rows, []).items[0];
    expect(unsaved.missing).toEqual(['Dossier No.']);
    expect(missingRequiredFields({ ...unsaved.display, name: '  ', location: '' })).toEqual([
      'Machine/Equipment Name',
      'Dossier No.',
      'Location',
    ]);
    const full = buildInstrumentList('CM-1', [], [stored()]).items[0];
    expect(full.missing).toEqual([]);
    // Optional fields empty -> still complete.
    const optionalEmpty = buildInstrumentList('CM-1', [], [
      stored({ assetTag: '', type: '', softwareName: '', softwareVersion: '' }),
    ]).items[0];
    expect(optionalEmpty.missing).toEqual([]);
  });

  it('5: rows with an empty serial go to noSerialRows only', () => {
    const rows = buildEquipmentRows(
      [
        job({ equipment: [item({ serialNumber: '', calibrationDate: '2025-01-10' })] }),
        job({ equipment: [item({ serialNumber: '   ', calibrationDate: '2026-03-10' })] }),
        job({ equipment: [item({ serialNumber: 'S-1', calibrationDate: '2026-01-10' })] }),
      ],
      TODAY
    );
    const { items, noSerialRows } = buildInstrumentList('CM-1', rows, []);
    expect(items.map((i) => i.serialKey)).toEqual(['S-1']);
    expect(noSerialRows.map((r) => r.calibrationDate)).toEqual(['2026-03-10', '2025-01-10']);
  });

  it("6: another customer's rows and an unlinked job with the same name are excluded", () => {
    const rows = buildEquipmentRows(
      [
        job({ equipment: [item({ serialNumber: 'S-1', calibrationDate: '2026-01-10' })] }),
        job({ customerCode: 'CM-2', customerName: 'Other', equipment: [item({ serialNumber: 'S-2', calibrationDate: '2026-01-10' })] }),
        job({ customerCode: '', customerName: 'Acme', equipment: [item({ serialNumber: 'S-3', calibrationDate: '2026-01-10' })] }),
        job({ customerCode: '', customerName: 'Acme', equipment: [item({ serialNumber: '', calibrationDate: '2026-01-10' })] }),
      ],
      TODAY
    );
    const { items, noSerialRows } = buildInstrumentList('CM-1', rows, [
      stored({ customerCode: 'CM-2', serialNumber: 'S-9', serialKey: 'S-9' }),
    ]);
    expect(items.map((i) => i.serialKey)).toEqual(['S-1']);
    expect(noSerialRows).toEqual([]);
  });

  it('7: summarizeMachines counts the UTM once (overdue) plus one other not-due serial', () => {
    const rows = buildEquipmentRows(
      [...utmJobs(), job({ equipment: [item({ serialNumber: 'S-2', calibrationDate: '2026-05-01' })] })],
      TODAY
    );
    expect(summarizeMachines(rows)).toEqual({ total: 2, overdue: 1, dueSoon: 0, notDue: 1 });
  });

  it("8: two empty-serial rows are two machines; an all-'no-date' machine is not counted", () => {
    const rows = buildEquipmentRows(
      [
        job({ equipment: [item({ serialNumber: '', calibrationDate: '2026-05-01' })] }),
        job({ equipment: [item({ serialNumber: '', calibrationDate: '2026-06-01' })] }),
        job({ equipment: [item({ serialNumber: 'ND-1' }), item({ name: 'Speed', serialNumber: 'ND-1' })] }),
      ],
      TODAY
    );
    expect(rows.filter((r) => r.status === 'no-date')).toHaveLength(2);
    expect(summarizeMachines(rows)).toEqual({ total: 2, overdue: 0, dueSoon: 0, notDue: 2 });
  });

  it('9: summarizeMachinesByCustomer counts machines, skips empty code, keeps the sort', () => {
    const rows = buildEquipmentRows(
      [
        ...utmJobs(), // CM-1: UTM overdue
        job({ equipment: [item({ serialNumber: 'S-2', calibrationDate: '2026-05-01' })] }), // CM-1 not due
        job({ customerCode: 'CM-0', customerName: 'Zero', equipment: [item({ serialNumber: 'S-3', calibrationDate: '2026-05-01' })] }),
        job({ customerCode: 'CM-3', customerName: 'Three', equipment: [item({ serialNumber: 'S-4', calibrationDate: '2025-12-01' })] }), // due soon
        job({ customerCode: '', customerName: 'Loose', equipment: [item({ serialNumber: 'S-5', calibrationDate: '2025-01-01' })] }),
      ],
      TODAY
    );
    expect(summarizeMachinesByCustomer(rows)).toEqual([
      { customerCode: 'CM-1', customerName: 'Acme', total: 2, overdue: 1, dueSoon: 0 },
      { customerCode: 'CM-3', customerName: 'Three', total: 1, overdue: 0, dueSoon: 1 },
      { customerCode: 'CM-0', customerName: 'Zero', total: 1, overdue: 0, dueSoon: 0 },
    ]);
  });

  it('10: summarize / summarizeByCustomer still count rows, not machines, on the case-7 rows', () => {
    const rows = buildEquipmentRows(
      [...utmJobs(), job({ equipment: [item({ serialNumber: 'S-2', calibrationDate: '2026-05-01' })] })],
      TODAY
    );
    expect(summarize(rows)).toEqual({ total: 3, overdue: 1, dueSoon: 0, notDue: 2 });
    expect(summarizeByCustomer(rows)).toEqual([
      { customerCode: 'CM-1', customerName: 'Acme', total: 3, overdue: 1, dueSoon: 0 },
    ]);
  });

  it('rows carry assetTag and machineLocation from the job item', () => {
    const rows = buildEquipmentRows(utmJobs(), TODAY);
    const speed = rows.find((r) => r.equipmentName === 'Crosshead Speed')!;
    expect(speed.assetTag).toBe('AT-1');
    expect(speed.machineLocation).toBe('Lab 1');
    const force = rows.find((r) => r.calibrationDate === '2025-06-01')!;
    expect(force.assetTag).toBe('');
    expect(force.machineLocation).toBe('');
  });
});
