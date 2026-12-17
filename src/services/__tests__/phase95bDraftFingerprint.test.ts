/**
 * Phase 95B Task 1 (gate): the draft fingerprint. Same content -> same
 * fingerprint, whatever the record page treats as "the same"; any one change
 * an import would replace -> a different fingerprint.
 */
import { describe, expect, it } from 'vitest';
import type { CalibrationRecord, RecorderTemplate } from '../../types';
import { canonicalJson, draftContentForFingerprint, draftFingerprint } from '../excelRecorder/draftFingerprint';

const TEMPLATE = {
  id: 'T1',
  name: 'Fingerprint template',
  equipmentTypeId: 'ET1',
  roundCount: 2,
  defaultRowCount: 5,
  allowRowAdd: true,
  recordNumberFormat: { parts: ['R'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
  sections: [
    {
      id: 'S',
      label: 'Readings',
      order: 0,
      columns: [
        { id: 'A', label: 'Applied', order: 0, type: 'number' },
        { id: 'B', label: 'Note', order: 1, type: 'text' },
        { id: 'F', label: 'Error', order: 2, type: 'formula', expression: 'S_A * 2' },
      ],
    },
  ],
  summaryFields: [],
  customFunctions: [],
  directions: [
    { id: 'TEN', label: 'Tension', enabledBy: 'DT' },
    { id: 'COM', label: 'Compression', enabledBy: 'DC' },
  ],
  status: 'active',
  version: 3,
  createdAt: new Date(0),
  updatedAt: new Date(0),
  createdBy: 'u',
  updatedBy: 'u',
} as unknown as RecorderTemplate;

function baseRecord(): CalibrationRecord {
  return {
    id: 'R1',
    jobId: 'J1',
    itemId: 'I1',
    equipmentTypeId: 'ET1',
    templateId: 'T1',
    templateVersion: 3,
    contextSnapshot: {
      job: {
        jobId: 'JOB-1', title: 't', customerName: 'c', customerAddress: 'a', customerContact: 'cc',
        customerEmail: 'e', customerPhone: 'p', assignedStaff: 's', receivedDate: '2026-12-01',
      },
      item: {
        name: 'n', manufacturer: 'm', model: 'mo', serialNumber: 'sn', assetTag: 'at', accessories: '',
        machineLocation: '', resolution: '0.1', unit: 'N', certificateNumber: '', calibrationDate: '', calibrationMethods: '',
      },
      capturedAt: new Date(1000),
    },
    environment: [
      { roundIndex: 1, temperatureC: 20.1 },
      { roundIndex: 2, temperatureC: 20.4 },
    ],
    rows: [
      { S_A: '10.50', S_B: 'ok', S_F: 21 },
      { S_A: null, S_B: '' },
      { S_A: '20', S_B: null },
    ],
    reportUnit: 'kN',
    columnUnits: { S_A: 'kN' },
    recordInputs: { DT: true, DC: true, NOTE: 'hello' },
    directions: {
      TEN: {
        rows: [{ S_A: '1', S_B: 'x' }],
        reportUnit: 'N',
        uucResolution: '0.01',
        uucUnit: 'N',
        inputs: { Z1: '0.002' },
        remark: 'tension ok',
      },
      COM: { rows: [{ S_A: '2' }] },
    },
    environmentInstrumentId: 'CAL-TMP-001',
    recordStandardIds: { SW: 'CAL-ELC-001' },
    summary: {},
    status: 'draft',
    createdAt: new Date(2000),
    createdBy: 'u1',
  };
}

async function fp(record: CalibrationRecord): Promise<string> {
  return draftFingerprint(TEMPLATE, record);
}

describe('Phase 95B draftFingerprint — same content gives the same fingerprint', () => {
  it('same when only key order differs', async () => {
    const a = baseRecord();
    const b = baseRecord();
    b.rows = [{ S_F: 21, S_B: 'ok', S_A: '10.50' }, { S_B: '', S_A: null }, { S_B: null, S_A: '20' }];
    b.recordInputs = { NOTE: 'hello', DC: true, DT: true };
    b.directions = { COM: b.directions!.COM, TEN: { remark: 'tension ok', inputs: { Z1: '0.002' }, uucUnit: 'N', uucResolution: '0.01', reportUnit: 'N', rows: [{ S_B: 'x', S_A: '1' }] } };
    expect(await fp(b)).toBe(await fp(a));
  });

  it('same with trailing blank rows added (record and direction rows)', async () => {
    const a = baseRecord();
    const b = baseRecord();
    b.rows = [...b.rows, { S_A: null, S_B: '' }, {}, { S_F: 99 }];
    b.directions!.TEN.rows = [...b.directions!.TEN.rows, {}, { S_A: '' }];
    expect(await fp(b)).toBe(await fp(a));
  });

  it('same for [] rows and one blank row', async () => {
    const a = baseRecord();
    const b = baseRecord();
    a.rows = [];
    b.rows = [{ S_A: null, S_B: '' }];
    a.directions!.COM = { rows: [] };
    b.directions!.COM = { rows: [{}] };
    expect(await fp(b)).toBe(await fp(a));
  });

  it("same for a null, '' or absent cell", async () => {
    const a = baseRecord();
    const b = baseRecord();
    const c = baseRecord();
    a.rows[0] = { S_A: '10.50', S_B: 'ok', S_F: 21 };
    a.rows[2] = { S_A: '20', S_B: null };
    b.rows[2] = { S_A: '20', S_B: '' };
    c.rows[2] = { S_A: '20' };
    const fa = await fp(a);
    expect(await fp(b)).toBe(fa);
    expect(await fp(c)).toBe(fa);
  });

  it("same when only a formula cell's value differs", async () => {
    const a = baseRecord();
    const b = baseRecord();
    b.rows[0] = { ...b.rows[0], S_F: 'awaiting' };
    const c = baseRecord();
    delete c.rows[0].S_F;
    expect(await fp(b)).toBe(await fp(a));
    expect(await fp(c)).toBe(await fp(a));
  });

  it('same for a false and an absent checkbox', async () => {
    const a = baseRecord();
    const b = baseRecord();
    a.recordInputs = { ...a.recordInputs, INSP: false };
    expect(await fp(a)).toBe(await fp(b));
  });

  it("same for '' and absent pick / override / remark / input", async () => {
    const a = baseRecord();
    const b = baseRecord();
    delete a.environmentInstrumentId;
    b.environmentInstrumentId = '';
    a.recordStandardIds = { SW: 'CAL-ELC-001' };
    b.recordStandardIds = { SW: 'CAL-ELC-001', OTHER: '' };
    a.directions!.COM = { rows: [{ S_A: '2' }] };
    b.directions!.COM = { rows: [{ S_A: '2' }], uucResolution: '', uucUnit: '', remark: '', inputs: { Z1: '' } };
    a.recordInputs = { ...a.recordInputs };
    b.recordInputs = { ...b.recordInputs, TEXT2: '' };
    expect(await fp(b)).toBe(await fp(a));
  });

  it('same when only status, excelExport, contextSnapshot, summary, createdAt differ', async () => {
    const a = baseRecord();
    const b = baseRecord();
    b.status = 'committed';
    (b as CalibrationRecord & { excelExport?: unknown }).excelExport = {
      exportId: 'x', exportedAt: '2026-12-08T00:00:00.000Z', exportedBy: 'u', exportedByName: 'U',
      templateVersion: 3, draftFingerprint: 'F', formatVersion: 1,
    };
    b.contextSnapshot = { ...b.contextSnapshot, job: { ...b.contextSnapshot.job, title: 'other' } };
    b.summary = { X: 1 };
    b.createdAt = new Date(99999);
    expect(await fp(b)).toBe(await fp(a));
  });
});

describe('Phase 95B draftFingerprint — one change gives a different fingerprint', () => {
  const changes: Array<[string, (r: CalibrationRecord) => void]> = [
    ['one grid cell', (r) => { r.rows[0] = { ...r.rows[0], S_A: '10.5' }; }],
    ['a blank row between two data rows removed', (r) => { r.rows = [r.rows[0], r.rows[2]]; }],
    ['one temperature', (r) => { r.environment = [{ roundIndex: 1, temperatureC: 20.1 }, { roundIndex: 2, temperatureC: 20.5 }]; }],
    ['one record input', (r) => { r.recordInputs = { ...r.recordInputs, NOTE: 'hello!' }; }],
    ['one direction input', (r) => { r.directions!.TEN = { ...r.directions!.TEN, inputs: { Z1: '0.003' } }; }],
    ['one direction remark', (r) => { r.directions!.TEN = { ...r.directions!.TEN, remark: 'changed' }; }],
    ['one direction uucResolution', (r) => { r.directions!.TEN = { ...r.directions!.TEN, uucResolution: '0.02' }; }],
    ['environmentInstrumentId', (r) => { r.environmentInstrumentId = 'CAL-TMP-002'; }],
    ['one recordStandardIds pick', (r) => { r.recordStandardIds = { SW: 'CAL-ELC-002' }; }],
    ['reportUnit', (r) => { r.reportUnit = 'N'; }],
    ['one columnUnits entry', (r) => { r.columnUnits = { S_A: 'N' }; }],
  ];

  for (const [name, change] of changes) {
    it(`different when ${name} changes`, async () => {
      const a = baseRecord();
      const b = baseRecord();
      change(b);
      expect(await fp(b)).not.toBe(await fp(a));
    });
  }
});

describe('Phase 95B draftFingerprint — output', () => {
  it('is 64 uppercase hex characters', async () => {
    expect(await fp(baseRecord())).toMatch(/^[0-9A-F]{64}$/);
  });

  it('canonicalJson sorts keys at every depth and drops undefined', () => {
    expect(canonicalJson({ b: 1, a: { d: undefined, c: [2, { z: 1, y: 'x' }] } })).toBe('{"a":{"c":[2,{"y":"x","z":1}]},"b":1}');
  });

  it('draftContentForFingerprint holds only the content an import replaces', () => {
    const content = draftContentForFingerprint(TEMPLATE, baseRecord());
    expect(Object.keys(content).sort()).toEqual(
      ['columnUnits', 'directions', 'environment', 'environmentInstrumentId', 'recordInputs', 'recordStandardIds', 'reportUnit', 'rows'],
    );
  });
});
