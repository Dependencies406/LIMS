import { describe, it, expect } from 'vitest';
import type { Equipment, Job } from '../../types';
import {
  listPreviousCertificates,
  filterPreviousCertificates,
  itemHasDetails,
  fillItemFromCertificate,
} from '../previousCertificates';

function item(over: Partial<Equipment> = {}): Equipment {
  return {
    id: 'eq',
    name: '',
    manufacturer: '',
    model: '',
    serialNumber: '',
    calibrationPoint: '',
    calibrationMethods: '',
    accessories: '',
    machineLocation: '',
    remark: '',
    ...over,
  };
}

function job(over: Partial<Job> = {}): Job {
  return {
    id: 'job',
    jobId: 'JOB-1',
    title: '',
    status: 'Completed',
    customerCode: 'C1',
    customerName: 'Acme',
    customerContact: '',
    equipment: [],
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    createdBy: 'u1',
    ...over,
  };
}

const certs = (list: ReturnType<typeof listPreviousCertificates>) => list.map((c) => c.certificateNumber);

describe('listPreviousCertificates', () => {
  it('takes only jobs whose customerCode matches (trimmed)', () => {
    const jobs = [
      job({ id: 'a', customerCode: ' C1 ', equipment: [item({ id: 'x', certificateNumber: 'A-1' })] }),
      job({ id: 'b', customerCode: 'C2', equipment: [item({ id: 'y', certificateNumber: 'B-1' })] }),
    ];
    expect(certs(listPreviousCertificates(jobs, ' C1', null))).toEqual(['A-1']);
  });

  it('returns [] for a blank customer code', () => {
    const jobs = [job({ equipment: [item({ certificateNumber: 'A-1' })] })];
    expect(listPreviousCertificates(jobs, '   ', null)).toEqual([]);
  });

  it('never matches by name: same customer name without the code is not taken', () => {
    const jobs = [
      job({ id: 'a', customerCode: '', customerName: 'Acme', equipment: [item({ certificateNumber: 'N-1' })] }),
      job({ id: 'b', customerCode: 'C9', customerName: 'Acme', equipment: [item({ certificateNumber: 'N-2' })] }),
    ];
    expect(listPreviousCertificates(jobs, 'C1', null)).toEqual([]);
  });

  it('skips Void, Superseded, deleted and the current job', () => {
    const jobs = [
      job({ id: 'void', status: 'Void', equipment: [item({ certificateNumber: 'V-1' })] }),
      job({ id: 'sup', status: 'Superseded', equipment: [item({ certificateNumber: 'S-1' })] }),
      job({ id: 'del', isDeleted: true, equipment: [item({ certificateNumber: 'D-1' })] }),
      job({ id: 'open', equipment: [item({ certificateNumber: 'O-1' })] }),
      job({ id: 'ok', status: 'In Progress', equipment: [item({ certificateNumber: 'K-1' })] }),
    ];
    expect(certs(listPreviousCertificates(jobs, 'C1', 'open'))).toEqual(['K-1']);
    expect(certs(listPreviousCertificates(jobs, 'C1', null))).toEqual(['O-1', 'K-1']);
  });

  it('skips items whose certificate number is blank, and trims the number', () => {
    const jobs = [
      job({
        equipment: [
          item({ id: '1', certificateNumber: '' }),
          item({ id: '2', certificateNumber: '   ' }),
          item({ id: '3' }),
          item({ id: '4', certificateNumber: '  CAL-7  ' }),
        ],
      }),
    ];
    expect(certs(listPreviousCertificates(jobs, 'C1', null))).toEqual(['CAL-7']);
  });

  it('a job with no equipment array gives no rows', () => {
    const noEquipment = job({ id: 'n' }) as any;
    delete noEquipment.equipment;
    expect(listPreviousCertificates([noEquipment], 'C1', null)).toEqual([]);
  });

  it('fills the row fields: key, jobDocId, jobId, calibrationDate and the untouched item', () => {
    const source = item({ id: 'eq-9', certificateNumber: 'X-1', calibrationDate: '2026-03-04', name: 'UTM' });
    const [row] = listPreviousCertificates([job({ id: 'doc-1', jobId: 'JOB-77', equipment: [source] })], 'C1', null);
    expect(row).toEqual({
      key: 'doc-1::eq-9',
      certificateNumber: 'X-1',
      jobDocId: 'doc-1',
      jobId: 'JOB-77',
      calibrationDate: '2026-03-04',
      item: source,
    });
    expect(row.item).toBe(source);
    const [blank] = listPreviousCertificates([job({ equipment: [item({ certificateNumber: 'Y' })] })], 'C1', null);
    expect(blank.calibrationDate).toBe('');
  });

  it('sorts by calibration date (newest first), then createdAt; blank/invalid dates last', () => {
    const jobs = [
      job({
        id: 'old',
        createdAt: new Date('2024-01-01T00:00:00Z'),
        equipment: [
          item({ id: '1', certificateNumber: 'D-2024', calibrationDate: '2024-05-01' }),
          item({ id: '2', certificateNumber: 'NODATE-OLD' }),
        ],
      }),
      job({
        id: 'new',
        createdAt: new Date('2026-01-01T00:00:00Z'),
        equipment: [
          item({ id: '3', certificateNumber: 'D-2026', calibrationDate: '2026-02-01' }),
          item({ id: '4', certificateNumber: 'BAD-NEW', calibrationDate: '2026-02-31' }),
          item({ id: '5', certificateNumber: 'SAME-NEW', calibrationDate: '2025-06-01' }),
        ],
      }),
      job({
        id: 'mid',
        createdAt: new Date('2025-01-01T00:00:00Z'),
        equipment: [item({ id: '6', certificateNumber: 'SAME-MID', calibrationDate: '2025-06-01' })],
      }),
    ];
    expect(certs(listPreviousCertificates(jobs, 'C1', null))).toEqual([
      'D-2026',
      'SAME-NEW',
      'SAME-MID',
      'D-2024',
      'BAD-NEW',
      'NODATE-OLD',
    ]);
  });

  it('one instrument calibrated three times gives three rows', () => {
    const jobs = ['2024-01-10', '2025-01-10', '2026-01-10'].map((d, i) =>
      job({
        id: `j${i}`,
        equipment: [item({ id: `e${i}`, serialNumber: 'SN-1', certificateNumber: `CERT-${i}`, calibrationDate: d })],
      })
    );
    const rows = listPreviousCertificates(jobs, 'C1', null);
    expect(certs(rows)).toEqual(['CERT-2', 'CERT-1', 'CERT-0']);
    expect(new Set(rows.map((r) => r.key)).size).toBe(3);
  });
});

describe('filterPreviousCertificates', () => {
  const list = listPreviousCertificates(
    [
      job({
        equipment: [
          item({ id: '1', certificateNumber: 'CAL-2026-001', calibrationDate: '2026-02-01', name: 'cal-match-by-name' }),
          item({ id: '2', certificateNumber: 'FRC-2025-010', calibrationDate: '2025-02-01', serialNumber: 'cal' }),
        ],
      }),
    ],
    'C1',
    null
  );

  it('is case-insensitive and matches the certificate number only', () => {
    expect(certs(filterPreviousCertificates(list, 'cal'))).toEqual(['CAL-2026-001']);
    expect(certs(filterPreviousCertificates(list, ' 20 '))).toEqual(['CAL-2026-001', 'FRC-2025-010']);
    expect(filterPreviousCertificates(list, 'zzz')).toEqual([]);
  });

  it('blank text returns the list unchanged', () => {
    expect(filterPreviousCertificates(list, '')).toBe(list);
    expect(filterPreviousCertificates(list, '   ')).toBe(list);
  });
});

describe('itemHasDetails', () => {
  it('false for an empty row, even with a certificate number, date, type or attachments', () => {
    expect(itemHasDetails(item())).toBe(false);
    expect(
      itemHasDetails(
        item({
          name: '  ',
          certificateNumber: 'C-1',
          calibrationDate: '2026-01-01',
          equipmentTypeId: 'type-1',
          attachments: [{} as any],
        })
      )
    ).toBe(false);
  });

  it('true when any copied field has text', () => {
    for (const field of [
      'name',
      'manufacturer',
      'model',
      'serialNumber',
      'assetTag',
      'calibrationPoint',
      'unit',
      'resolution',
      'calibrationMethods',
      'accessories',
      'machineLocation',
      'remark',
    ] as const) {
      expect(itemHasDetails(item({ [field]: 'x' }))).toBe(true);
    }
  });
});

describe('fillItemFromCertificate', () => {
  const source = item({
    id: 'src-id',
    no: 9,
    name: 'Universal Testing Machine',
    manufacturer: 'Instron',
    model: '5982',
    serialNumber: 'SN-1',
    assetTag: 'TAG-1',
    calibrationPoint: '0-100 kN',
    unit: 'kN',
    resolution: '0.01',
    calibrationMethods: 'ISO 7500-1',
    accessories: 'Load cell',
    machineLocation: 'Lab 2',
    remark: 'Old remark',
    certificateNumber: 'OLD-CERT',
    calibrationDate: '2025-01-01',
    equipmentTypeId: 'type-utm',
    attachments: [{ id: 'old-file' } as any],
    spreadsheetData: { data: [['old']] } as any,
  });

  it('copies the 12 fields and the equipment type', () => {
    const out = fillItemFromCertificate(item({ id: 't' }), source);
    expect(out).toMatchObject({
      name: 'Universal Testing Machine',
      manufacturer: 'Instron',
      model: '5982',
      serialNumber: 'SN-1',
      assetTag: 'TAG-1',
      calibrationPoint: '0-100 kN',
      unit: 'kN',
      resolution: '0.01',
      calibrationMethods: 'ISO 7500-1',
      accessories: 'Load cell',
      machineLocation: 'Lab 2',
      remark: 'Old remark',
      equipmentTypeId: 'type-utm',
    });
  });

  it("keeps the target's id, no, certificate number, date, attachments and spreadsheet data", () => {
    const targetFiles = [{ id: 'new-file' } as any];
    const targetSheet = { data: [['new']] } as any;
    const target = item({
      id: 'target-id',
      no: 2,
      certificateNumber: 'NEW-CERT',
      calibrationDate: '2026-10-01',
      attachments: targetFiles,
      spreadsheetData: targetSheet,
    });
    const out = fillItemFromCertificate(target, source);
    expect(out.id).toBe('target-id');
    expect(out.no).toBe(2);
    expect(out.certificateNumber).toBe('NEW-CERT');
    expect(out.calibrationDate).toBe('2026-10-01');
    expect(out.attachments).toBe(targetFiles);
    expect(out.spreadsheetData).toBe(targetSheet);
  });

  it('a target without those fields does not get them from the source', () => {
    const out = fillItemFromCertificate(item({ id: 't' }), source);
    expect(out.id).toBe('t');
    expect('no' in out).toBe(false);
    expect('certificateNumber' in out).toBe(false);
    expect('calibrationDate' in out).toBe(false);
    expect('attachments' in out).toBe(false);
    expect('spreadsheetData' in out).toBe(false);
  });

  it('returns a new object and leaves target and source untouched', () => {
    const target = item({ id: 't', name: 'Before' });
    const sourceCopy = JSON.parse(JSON.stringify(source));
    const out = fillItemFromCertificate(target, source);
    expect(out).not.toBe(target);
    expect(target.name).toBe('Before');
    expect(JSON.parse(JSON.stringify(source))).toEqual(sourceCopy);
  });

  it("clears fields the source lacks, and never writes undefined", () => {
    const sparse = { id: 's', name: 'Gauge', certificateNumber: 'S-1' } as unknown as Equipment;
    const target = item({
      id: 't',
      manufacturer: 'Keep?',
      assetTag: 'T',
      unit: 'mm',
      resolution: '0.1',
      remark: 'r',
      equipmentTypeId: 'stale-type',
    });
    const out = fillItemFromCertificate(target, sparse);
    expect(out.name).toBe('Gauge');
    expect(out.manufacturer).toBe('');
    expect(out.assetTag).toBe('');
    expect(out.unit).toBe('');
    expect(out.resolution).toBe('');
    expect(out.remark).toBe('');
    expect(out.equipmentTypeId).toBe('');
    for (const [key, value] of Object.entries(out)) {
      expect(value, key).not.toBeUndefined();
    }
  });

  it("equipmentTypeId is '' when the source's is blank", () => {
    expect(fillItemFromCertificate(item({ id: 't' }), item({ equipmentTypeId: '  ' })).equipmentTypeId).toBe('');
    expect(fillItemFromCertificate(item({ id: 't' }), item({ equipmentTypeId: 'type-2' })).equipmentTypeId).toBe(
      'type-2'
    );
  });
});
