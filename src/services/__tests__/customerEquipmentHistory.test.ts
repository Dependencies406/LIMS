import { describe, it, expect } from 'vitest';
import type { Equipment, Job, JobStatus } from '../../types';
import {
  addMonthsClamped,
  buildEquipmentRows,
  describeDaysUntilDue,
  formatDateDMY,
  summarize,
  summarizeByCustomer,
} from '../customerEquipmentHistory';

const TODAY = new Date(2026, 8, 28); // 2026-09-28 local

let seq = 0;

function item(overrides: Partial<Equipment> = {}): Equipment {
  seq += 1;
  return {
    id: `eq-${seq}`,
    name: 'Force Gauge',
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
    customerContact: '',
    createdAt: new Date(2025, 0, 1),
    updatedAt: new Date(2025, 0, 1),
    createdBy: 'u',
    ...overrides,
  };
}

function oneRow(calibrationDate: string) {
  const rows = buildEquipmentRows([job({ equipment: [item({ calibrationDate })] })], TODAY);
  expect(rows).toHaveLength(1);
  return rows[0];
}

describe('customerEquipmentHistory', () => {
  it('case 1: cal 2025-09-28 -> due 2026-09-28, 0 days, due-soon', () => {
    const r = oneRow('2025-09-28');
    expect(r.dueDate).toBe('2026-09-28');
    expect(r.daysUntilDue).toBe(0);
    expect(r.status).toBe('due-soon');
  });

  it('case 2: cal 2025-09-27 -> due 2026-09-27, -1 days, overdue', () => {
    const r = oneRow('2025-09-27');
    expect(r.dueDate).toBe('2026-09-27');
    expect(r.daysUntilDue).toBe(-1);
    expect(r.status).toBe('overdue');
  });

  it('case 3: cal 2025-11-27 -> due 2026-11-27, 60 days, due-soon', () => {
    const r = oneRow('2025-11-27');
    expect(r.dueDate).toBe('2026-11-27');
    expect(r.daysUntilDue).toBe(60);
    expect(r.status).toBe('due-soon');
  });

  it('case 4: cal 2025-11-28 -> due 2026-11-28, 61 days, not-due', () => {
    const r = oneRow('2025-11-28');
    expect(r.dueDate).toBe('2026-11-28');
    expect(r.daysUntilDue).toBe(61);
    expect(r.status).toBe('not-due');
  });

  it('case 5: cal 2024-02-29 -> due 2025-02-28', () => {
    expect(oneRow('2024-02-29').dueDate).toBe('2025-02-28');
    expect(addMonthsClamped('2024-02-29', 12)).toBe('2025-02-28');
    expect(addMonthsClamped('2025-01-31', 1)).toBe('2025-02-28');
    expect(addMonthsClamped('2025-12-15', 1)).toBe('2026-01-15');
    expect(addMonthsClamped('28/09/2025', 12)).toBe('');
    expect(addMonthsClamped('2025-02-31', 12)).toBe('');
    expect(addMonthsClamped('', 12)).toBe('');
  });

  it('case 6: Void, Superseded and deleted jobs produce no rows', () => {
    const eq = () => [item({ calibrationDate: '2025-10-01' })];
    const rows = buildEquipmentRows(
      [
        job({ status: 'Void', equipment: eq() }),
        job({ status: 'Superseded', equipment: eq() }),
        job({ isDeleted: true, equipment: eq() }),
      ],
      TODAY
    );
    expect(rows).toEqual([]);
  });

  it('case 7: Pending job without date -> no row; Completed job without date -> no-date row, not counted', () => {
    const pending = job({ status: 'Pending', equipment: [item()] });
    expect(buildEquipmentRows([pending], TODAY)).toEqual([]);

    const completed = job({ status: 'Completed', equipment: [item()] });
    const rows = buildEquipmentRows([completed], TODAY);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('no-date');
    expect(rows[0].calibrationDate).toBe('');
    expect(rows[0].dueDate).toBe('');
    expect(rows[0].daysUntilDue).toBeNull();
    expect(summarize(rows)).toEqual({ total: 0, overdue: 0, dueSoon: 0, notDue: 0 });
  });

  it('case 8: same customer, serials differing by case/whitespace -> newest is latest, older is recalibrated', () => {
    const rows = buildEquipmentRows(
      [
        job({ equipment: [item({ serialNumber: ' ab123 ', calibrationDate: '2024-10-01' })] }),
        job({ equipment: [item({ serialNumber: 'AB123', calibrationDate: '2025-10-01' })] }),
      ],
      TODAY
    );
    const y2024 = rows.find((r) => r.calibrationDate === '2024-10-01')!;
    const y2025 = rows.find((r) => r.calibrationDate === '2025-10-01')!;
    expect(y2025.isLatest).toBe(true);
    expect(y2025.status).not.toBe('recalibrated');
    expect(y2024.isLatest).toBe(false);
    expect(y2024.status).toBe('recalibrated');
    expect(summarize(rows).total).toBe(1);
  });

  it('case 9: same serial under two customer codes -> two instruments', () => {
    const rows = buildEquipmentRows(
      [
        job({ customerCode: 'CM-1', equipment: [item({ serialNumber: 'S1', calibrationDate: '2025-10-01' })] }),
        job({ customerCode: 'CM-2', equipment: [item({ serialNumber: 'S1', calibrationDate: '2025-10-01' })] }),
      ],
      TODAY
    );
    expect(rows.every((r) => r.isLatest)).toBe(true);
    expect(summarize(rows).total).toBe(2);
  });

  it('case 10: two items with empty serial at one customer -> two instruments', () => {
    const rows = buildEquipmentRows(
      [
        job({
          equipment: [
            item({ serialNumber: '', calibrationDate: '2024-10-01' }),
            item({ serialNumber: '  ', calibrationDate: '2025-10-01' }),
          ],
        }),
      ],
      TODAY
    );
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.isLatest)).toBe(true);
    expect(summarize(rows).total).toBe(2);
  });

  it('case 11: empty item certificate falls back to the job certificate number', () => {
    const rows = buildEquipmentRows(
      [
        job({
          certificateNumber: 'X-001',
          equipment: [
            item({ certificateNumber: '', calibrationDate: '2025-10-01' }),
            item({ certificateNumber: 'ITEM-9', calibrationDate: '2025-10-01' }),
          ],
        }),
      ],
      TODAY
    );
    expect(rows[0].certificateNumber).toBe('X-001');
    expect(rows[1].certificateNumber).toBe('ITEM-9');
    const none = buildEquipmentRows([job({ equipment: [item({ calibrationDate: '2025-10-01' })] })], TODAY);
    expect(none[0].certificateNumber).toBe('');
  });

  it('case 12: DD/MM/YYYY calibrationDate in a Completed job -> no-date', () => {
    const r = buildEquipmentRows(
      [job({ status: 'Completed', equipment: [item({ calibrationDate: '28/09/2025' })] })],
      TODAY
    )[0];
    expect(r.status).toBe('no-date');
    expect(r.calibrationDate).toBe('');
  });

  it('case 13: summarizeByCustomer sorts overdue desc, dueSoon desc, code asc, and omits empty customers', () => {
    const mk = (customerCode: string, name: string, dates: string[]) =>
      job({
        customerCode,
        customerName: name,
        equipment: dates.map((d) => item({ calibrationDate: d })),
      });
    const OVERDUE = '2024-01-10';
    const SOON = '2025-10-15';
    const NOT_DUE = '2026-03-01';
    const rows = buildEquipmentRows(
      [
        mk('CM-C', 'Cee', [SOON]),
        mk('CM-A', 'Ay', [NOT_DUE, NOT_DUE]),
        mk('CM-B', 'Bee', [OVERDUE, SOON]),
        mk('CM-D', 'Dee', [OVERDUE]),
        mk('CM-E', 'Ee', [SOON]),
        // completed but undated: never counted, so CM-Z must not appear
        job({ customerCode: 'CM-Z', customerName: 'Zed', equipment: [item()] }),
      ],
      TODAY
    );
    expect(summarizeByCustomer(rows)).toEqual([
      { customerCode: 'CM-B', customerName: 'Bee', total: 2, overdue: 1, dueSoon: 1 },
      { customerCode: 'CM-D', customerName: 'Dee', total: 1, overdue: 1, dueSoon: 0 },
      { customerCode: 'CM-C', customerName: 'Cee', total: 1, overdue: 0, dueSoon: 1 },
      { customerCode: 'CM-E', customerName: 'Ee', total: 1, overdue: 0, dueSoon: 1 },
      { customerCode: 'CM-A', customerName: 'Ay', total: 2, overdue: 0, dueSoon: 0 },
    ]);
  });

  describe('display helpers', () => {
    it('formatDateDMY', () => {
      expect(formatDateDMY('2026-09-28')).toBe('28/09/2026');
      expect(formatDateDMY('')).toBe('—');
      expect(formatDateDMY('28/09/2026')).toBe('—');
    });

    it('describeDaysUntilDue', () => {
      expect(describeDaysUntilDue(-12)).toBe('12 days overdue');
      expect(describeDaysUntilDue(-1)).toBe('1 day overdue');
      expect(describeDaysUntilDue(0)).toBe('Due today');
      expect(describeDaysUntilDue(1)).toBe('in 1 day');
      expect(describeDaysUntilDue(60)).toBe('in 60 days');
      expect(describeDaysUntilDue(null)).toBe('—');
    });
  });

  describe('jobs not linked to a customer (empty customerCode)', () => {
    it('a: customerCode undefined -> row.customerCode is an empty string', () => {
      const j = job({ equipment: [item({ calibrationDate: '2025-10-01' })] });
      delete (j as { customerCode?: string }).customerCode;
      const rows = buildEquipmentRows([j], TODAY);
      expect(rows).toHaveLength(1);
      expect(rows[0].customerCode).toBe('');
    });

    it('b: two unlinked jobs with different names and the same serial -> two instruments', () => {
      const rows = buildEquipmentRows(
        [
          job({ customerCode: '', customerName: 'A Co', equipment: [item({ serialNumber: 'S1', calibrationDate: '2025-10-01' })] }),
          job({ customerCode: '', customerName: 'B Co', equipment: [item({ serialNumber: 'S1', calibrationDate: '2025-10-01' })] }),
        ],
        TODAY
      );
      expect(rows.every((r) => r.isLatest)).toBe(true);
      expect(summarize(rows).total).toBe(2);
    });

    it('c: two unlinked jobs with the same name (case/space-insensitive) and serial -> one instrument', () => {
      const rows = buildEquipmentRows(
        [
          job({ customerCode: '', customerName: ' a co ', equipment: [item({ serialNumber: 'S1', calibrationDate: '2024-10-01' })] }),
          job({ customerCode: '', customerName: 'A CO', equipment: [item({ serialNumber: 'S1', calibrationDate: '2025-10-01' })] }),
        ],
        TODAY
      );
      const older = rows.find((r) => r.calibrationDate === '2024-10-01')!;
      const newer = rows.find((r) => r.calibrationDate === '2025-10-01')!;
      expect(newer.isLatest).toBe(true);
      expect(older.isLatest).toBe(false);
      expect(older.status).toBe('recalibrated');
      expect(summarize(rows).total).toBe(1);
    });
  });

  describe('Phase 44B: instrument = customer + serial + equipment type', () => {
    it('d: same customer and serial, different equipment types -> two instruments, neither recalibrated', () => {
      const rows = buildEquipmentRows(
        [
          job({ equipment: [item({ name: 'Force Gauge', serialNumber: 'S1', calibrationDate: '2025-10-01' })] }),
          job({ equipment: [item({ name: 'Torque Wrench', serialNumber: 'S1', calibrationDate: '2024-10-01' })] }),
        ],
        TODAY
      );
      expect(rows).toHaveLength(2);
      expect(rows.every((r) => r.isLatest)).toBe(true);
      expect(rows.some((r) => r.status === 'recalibrated')).toBe(false);
      expect(summarize(rows).total).toBe(2);
    });

    it('e: equipment type compares case-insensitively with inner whitespace collapsed -> one instrument', () => {
      const rows = buildEquipmentRows(
        [
          job({ equipment: [item({ name: ' force  gauge ', serialNumber: 'S1', calibrationDate: '2024-10-01' })] }),
          job({ equipment: [item({ name: 'FORCE GAUGE', serialNumber: 'S1', calibrationDate: '2025-10-01' })] }),
        ],
        TODAY
      );
      const older = rows.find((r) => r.calibrationDate === '2024-10-01')!;
      const newer = rows.find((r) => r.calibrationDate === '2025-10-01')!;
      expect(newer.isLatest).toBe(true);
      expect(older.isLatest).toBe(false);
      expect(older.status).toBe('recalibrated');
      expect(summarize(rows).total).toBe(1);
    });

    it('f: summarizeByCustomer ignores a row with an empty customerCode', () => {
      const rows = buildEquipmentRows(
        [
          job({ customerCode: 'CM-1', equipment: [item({ calibrationDate: '2024-01-10' })] }),
          job({ customerCode: '', customerName: 'Unlinked Co', equipment: [item({ calibrationDate: '2024-01-10' })] }),
        ],
        TODAY
      );
      expect(summarize(rows).total).toBe(2); // the unlinked row still counts in the overall cards
      expect(summarizeByCustomer(rows)).toEqual([
        { customerCode: 'CM-1', customerName: '', total: 1, overdue: 1, dueSoon: 0 },
      ]);
    });

    it("g: row carries the job's contact, phone and email; '' when the job has none", () => {
      const withContact = job({
        customerContact: 'Somchai',
        customerPhone: '081-234-5678',
        customerEmail: 'somchai@example.com',
        equipment: [item({ calibrationDate: '2025-10-01' })],
      });
      const without = job({ equipment: [item({ calibrationDate: '2025-10-01' })] });
      const rows = buildEquipmentRows([withContact, without], TODAY);
      const a = rows.find((r) => r.jobDocId === withContact.id)!;
      const b = rows.find((r) => r.jobDocId === without.id)!;
      expect(a.jobCustomerContact).toBe('Somchai');
      expect(a.jobCustomerPhone).toBe('081-234-5678');
      expect(a.jobCustomerEmail).toBe('somchai@example.com');
      expect(b.jobCustomerContact).toBe('');
      expect(b.jobCustomerPhone).toBe('');
      expect(b.jobCustomerEmail).toBe('');
    });
  });

  describe('extras', () => {
    it('tie on calibration date is broken by the later job.createdAt', () => {
      const older = job({
        createdAt: new Date(2025, 0, 1),
        equipment: [item({ serialNumber: 'T1', calibrationDate: '2025-10-01' })],
      });
      const newer = job({
        createdAt: new Date(2025, 5, 1),
        equipment: [item({ serialNumber: 'T1', calibrationDate: '2025-10-01' })],
      });
      const rows = buildEquipmentRows([newer, older], TODAY);
      expect(rows.find((r) => r.jobDocId === newer.id)!.isLatest).toBe(true);
      expect(rows.find((r) => r.jobDocId === older.id)!.status).toBe('recalibrated');
    });

    it('a no-date row never beats a dated row of the same instrument', () => {
      const dated = job({ equipment: [item({ serialNumber: 'N1', calibrationDate: '2024-10-01' })] });
      const undated = job({
        createdAt: new Date(2026, 0, 1),
        equipment: [item({ serialNumber: 'N1' })],
      });
      const rows = buildEquipmentRows([dated, undated], TODAY);
      expect(rows.find((r) => r.jobDocId === dated.id)!.isLatest).toBe(true);
      expect(rows.find((r) => r.jobDocId === undated.id)!.isLatest).toBe(false);
    });

    it('a recalibrated instrument shows the old certificate as recalibrated, not overdue', () => {
      const rows = buildEquipmentRows(
        [
          job({ equipment: [item({ serialNumber: 'R1', calibrationDate: '2024-01-10' })] }),
          job({ equipment: [item({ serialNumber: 'R1', calibrationDate: '2026-01-10' })] }),
        ],
        TODAY
      );
      expect(rows.filter((r) => r.status === 'overdue')).toEqual([]);
      expect(summarize(rows)).toEqual({ total: 1, overdue: 0, dueSoon: 0, notDue: 1 });
    });

    it('empty or whitespace calibrationDate (as saved by the job form) is undated, not dated', () => {
      for (const blank of ['', '   ']) {
        expect(
          buildEquipmentRows([job({ status: 'Pending', equipment: [item({ calibrationDate: blank })] })], TODAY)
        ).toEqual([]);
        const r = buildEquipmentRows(
          [job({ status: 'Completed', equipment: [item({ calibrationDate: blank })] })],
          TODAY
        )[0];
        expect(r.status).toBe('no-date');
        expect(r.calibrationDate).toBe('');
        expect(r.dueDate).toBe('');
        expect(r.daysUntilDue).toBeNull();
      }
    });

    it('rejects calendar-invalid dates such as 2025-02-31', () => {
      const rows = buildEquipmentRows(
        [job({ status: 'Pending', equipment: [item({ calibrationDate: '2025-02-31' })] })],
        TODAY
      );
      expect(rows).toEqual([]);
    });

    it('tolerates a job with no equipment array', () => {
      const j = job({ equipment: [] });
      delete (j as { equipment?: Equipment[] }).equipment;
      expect(buildEquipmentRows([j], TODAY)).toEqual([]);
    });
  });
});
