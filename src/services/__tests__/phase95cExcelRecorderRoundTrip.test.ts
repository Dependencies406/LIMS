/**
 * Phase 95C Task 1c — the round-trip GATE: export a saved Draft (95B builder),
 * fill only "Performed by" (the export leaves it blank), read the file back,
 * run the import check, apply its `draftUpdate` to the same record the way
 * updateDraftRecord's transaction.update would (each field it sends replaces
 * the stored one whole; an undefined field is not sent), and the Draft's
 * fingerprint must not change.
 */
import { describe, expect, it, vi } from 'vitest';
import ExcelJS from 'exceljs';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import type { CalibrationRecord, EquipmentRecord, ExcelExportInfo, Job, RecorderTemplate } from '../../types';
import type { StandardOption } from '../referenceStandardOptions';
import { buildExcelRecorderWorkbook, type ExcelCellMap, type ExcelRecorderExportInput } from '../excelRecorder/excelRecorderWorkbook';
import { draftFingerprint } from '../excelRecorder/draftFingerprint';
import { readExcelRecorderWorkbook } from '../excelRecorder/excelRecorderReader';
import { checkExcelRecorderImport, type DraftUpdate } from '../excelRecorder/excelRecorderImportCheck';

// ── Fixtures ─────────────────────────────────────────────────────────────────

const BASE_TEMPLATE = {
  id: 'T1',
  equipmentTypeId: 'ET1',
  defaultRowCount: 5,
  recordNumberFormat: { parts: ['R'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
  summaryFields: [],
  customFunctions: [],
  status: 'active',
  version: 4,
  createdAt: new Date(0),
  updatedAt: new Date(0),
  createdBy: 'u',
  updatedBy: 'u',
};

/** Without directions: every kind of grid column, record inputs of each type, 2 rounds, a record standard, units. */
const PLAIN_TEMPLATE = {
  ...BASE_TEMPLATE,
  name: 'Force Plain',
  roundCount: 2,
  environmentRounds: [{ label: 'Start', requiredWhen: ['INSP'] }, {}],
  allowRowAdd: true,
  recordInputs: [
    { id: 'INSP', label: 'Machine inspected', type: 'checkbox', mustBeTicked: true },
    { id: 'CHK2', label: 'Second check', type: 'checkbox' },
    { id: 'NOTE', label: 'Customer note', type: 'text' },
    { id: 'RES', label: 'Resolution typed', type: 'number' },
  ],
  recordStandards: [{ id: 'SW', label: 'Stopwatch', categories: ['ELC'] }],
  sections: [
    {
      id: 'S',
      label: 'Readings',
      order: 0,
      columns: [
        { id: 'A', label: 'Applied', order: 0, type: 'number', unitMode: 'selectable', unitChoices: ['N', 'kN'] },
        { id: 'STD', label: 'Standard', order: 1, type: 'standard' },
        { id: 'SEL', label: 'Direction', order: 2, type: 'selection', choices: ['Up', 'Down', '10'] },
        { id: 'F', label: 'Formula', order: 3, type: 'formula', expression: 'S_A * REPORT_TO_N' },
      ],
    },
    { id: 'X', label: 'Extra', order: 1, columns: [{ id: 'T', label: 'Gauge', order: 0, type: 'text' }] },
  ],
} as unknown as RecorderTemplate;

/** Two directions, direction inputs, a text block printing REMARK, a reporting unit, spare rows. */
const DIRECTION_TEMPLATE = {
  ...BASE_TEMPLATE,
  name: 'Force Directions',
  roundCount: 1,
  allowRowAdd: true,
  recordInputs: [
    { id: 'DT', label: 'Tension used', type: 'checkbox' },
    { id: 'DC', label: 'Compression used', type: 'checkbox' },
    { id: 'NOTE', label: 'Note', type: 'text' },
    { id: 'NUM', label: 'Count', type: 'number' },
  ],
  directions: [
    { id: 'TEN', label: 'Tension', enabledBy: 'DT' },
    { id: 'COM', label: 'Compression', enabledBy: 'DC' },
  ],
  directionInputs: [
    { id: 'Z1', label: 'Zero after Run 1' },
    { id: 'Z2', label: 'Zero after Run 2' },
  ],
  reportBlocks: [{ id: 'TX', label: 'Text', order: 0, kind: 'text', columns: [], defaultRowCount: 0, text: 'Remark: {REMARK}' }],
  sections: [
    {
      id: 'S',
      label: 'Readings',
      order: 0,
      columns: [
        { id: 'A', label: 'Applied', order: 0, type: 'number' },
        { id: 'STD', label: 'Standard', order: 1, type: 'standard' },
        { id: 'SEL', label: 'Run', order: 2, type: 'selection', choices: ['R1', 'R2'] },
        { id: 'T', label: 'Note', order: 3, type: 'text' },
        { id: 'F', label: 'Formula', order: 4, type: 'formula', expression: 'S_A / REPORT_TO_N' },
      ],
    },
  ],
} as unknown as RecorderTemplate;

const CONTEXT: ExcelRecorderExportInput['context'] = {
  job: {
    jobId: 'JOB-2026-001', title: 'Annual calibration', customerName: 'Acme', customerAddress: '1 Road',
    customerContact: 'Jane', customerEmail: 'j@a.test', customerPhone: '555', assignedStaff: 'uid-staff',
    receivedDate: '2026-12-01',
  },
  item: {
    name: 'UTM', manufacturer: 'Maker', model: 'M1', serialNumber: 'SN-9', assetTag: 'AT-9', accessories: 'Grips',
    machineLocation: 'Lab A', resolution: '0.1', unit: 'kN', certificateNumber: 'CERT-1', calibrationDate: '2026-12-08',
    calibrationMethods: 'ISO 7500-1',
  },
};

/** The Job as LIMS holds it, giving CONTEXT through buildContextSnapshot. */
const JOB = {
  id: 'jobDoc1',
  jobId: 'JOB-2026-001', title: 'Annual calibration', customerName: 'Acme', customerAddress: '1 Road',
  customerContact: 'Jane', customerEmail: 'j@a.test', customerPhone: '555', assignedStaff: 'uid-staff',
  startDate: '2026-12-01',
  equipment: [
    {
      id: 'item1', name: 'UTM', manufacturer: 'Maker', model: 'M1', serialNumber: 'SN-9', assetTag: 'AT-9', accessories: 'Grips',
      machineLocation: 'Lab A', resolution: '0.1', unit: 'kN', certificateNumber: 'CERT-1', calibrationDate: '2026-12-08',
      calibrationMethods: 'ISO 7500-1', calibrationPoint: '', remark: '',
    },
  ],
} as unknown as Job;

const STANDARD_OPTIONS = [
  { key: 'EQ1::E1', label: 'CAL-FRC-001 — 1-10 N' },
  { key: 'EQ1::E2', label: 'CAL-FRC-001 — 1-10 N' },
  { key: 'EQ2::E9', label: 'CAL-FRC-002 — 10-100 kN' },
] as unknown as StandardOption[];
const TEMPERATURE_INSTRUMENTS = [{ id: 'CAL-TMP-001', name: 'Thermometer', category: 'TMP' }] as unknown as EquipmentRecord[];
const RECORD_STANDARD_EQUIPMENT = [
  { id: 'CAL-ELC-001', name: 'Stopwatch A', category: 'ELC' },
  { id: 'CAL-FRC-009', name: 'Load cell', category: 'FRC' },
] as unknown as EquipmentRecord[];

function baseRecord(overrides: Partial<CalibrationRecord>): CalibrationRecord {
  return {
    id: 'REC-1', jobId: 'jobDoc1', itemId: 'item1', equipmentTypeId: 'ET1', templateId: 'T1', templateVersion: 4,
    contextSnapshot: { ...CONTEXT, capturedAt: new Date(0) },
    environment: [], rows: [], summary: {}, status: 'draft', createdAt: new Date(0), createdBy: 'u1',
    ...overrides,
  };
}

/** Grid values as the page stores them (Task 1a): typed numbers are numbers, other text strings. */
const PLAIN_RECORD = baseRecord({
  environment: [{ roundIndex: 1, temperatureC: 20.5 }, { roundIndex: 2, temperatureC: 21 }],
  rows: [
    { S_A: 10.5, S_STD: 'EQ1::E1', S_SEL: 'Up', S_F: 99, X_T: 'g1' },
    { S_A: 20, S_STD: 'EQ2::E9', S_SEL: 'Down', S_F: null, X_T: 123 },
    { S_A: -0.25, S_STD: 'EQ1::E2', S_SEL: 10, X_T: 'TRUE' },
    { S_A: null, S_STD: null, S_SEL: null, X_T: null },
  ],
  recordInputs: { INSP: true, CHK2: false, NOTE: 'hello', RES: '0.10' },
  environmentInstrumentId: 'CAL-TMP-001',
  recordStandardIds: { SW: 'CAL-ELC-001' },
  reportUnit: 'kN',
  columnUnits: { S_A: 'kN' },
});

const DIRECTION_RECORD = baseRecord({
  environment: [{ roundIndex: 1, temperatureC: 22.5 }],
  recordInputs: { DT: true, DC: false, NOTE: 'n1', NUM: '5' },
  environmentInstrumentId: 'CAL-TMP-001',
  directions: {
    TEN: {
      rows: [
        { S_A: 1, S_STD: 'EQ1::E1', S_SEL: 'R1', S_T: 'ok', S_F: 5 },
        { S_A: 2.5, S_STD: 'EQ1::E1', S_SEL: 'R2', S_T: null },
      ],
      reportUnit: 'N',
      uucResolution: '0.01',
      uucUnit: 'N',
      inputs: { Z1: '0.002', Z2: '-0.001' },
      remark: 'tension ok',
    },
    // Unticked (DC false): its data stays (F4).
    COM: { rows: [{ S_A: 2, S_STD: 'EQ2::E9', S_SEL: null, S_T: 'c' }, {}], reportUnit: 'kN', inputs: { Z1: '0' } },
  },
});

// ── Helpers ──────────────────────────────────────────────────────────────────

async function exportDraft(template: RecorderTemplate, draft: CalibrationRecord): Promise<{ record: CalibrationRecord; buffer: ArrayBuffer }> {
  const info: ExcelExportInfo = {
    exportId: 'exp-123',
    exportedAt: '2026-12-08T03:04:05.000Z',
    exportedBy: 'uid-1',
    exportedByName: 'Tech One',
    templateVersion: draft.templateVersion,
    draftFingerprint: await draftFingerprint(template, draft),
    formatVersion: 1,
  };
  const record = { ...draft, excelExport: info };
  const workbook = buildExcelRecorderWorkbook({
    template,
    record,
    context: CONTEXT,
    assignedStaffName: 'Staff Person',
    company: null,
    standardOptions: STANDARD_OPTIONS,
    temperatureInstruments: TEMPERATURE_INSTRUMENTS,
    recordStandardEquipment: RECORD_STANDARD_EQUIPMENT,
    info,
  });
  return { record, buffer: (await workbook.xlsx.writeBuffer()) as ArrayBuffer };
}

/** Loads the written file, sets the cellMap cells given (as typed text), writes it again. */
async function typeIntoFile(buffer: ArrayBuffer, edits: (map: ExcelCellMap) => Array<{ sheet: string; cell: string; text: string | null }>): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const metaSheet = workbook.getWorksheet('_meta')!;
  let cellMapText = '';
  metaSheet.eachRow((row) => {
    if (row.getCell(1).value === 'cellMap') cellMapText = String(row.getCell(2).value);
  });
  for (const edit of edits(JSON.parse(cellMapText) as ExcelCellMap)) {
    workbook.getWorksheet(edit.sheet)!.getCell(edit.cell).value = edit.text;
  }
  return (await workbook.xlsx.writeBuffer()) as ArrayBuffer;
}

function performedByEdit(map: ExcelCellMap) {
  const cell = map.inputs.find((input) => input.target.kind === 'performedBy')!;
  return [{ sheet: cell.sheet, cell: cell.cell, text: 'Somchai' }];
}

/** As updateDraftRecord's transaction.update: each sent field replaces the stored one whole; undefined is not sent. */
function applyDraftUpdate(record: CalibrationRecord, update: DraftUpdate): CalibrationRecord {
  const after: CalibrationRecord = { ...record };
  for (const [key, value] of Object.entries(update)) {
    if (value !== undefined) (after as unknown as Record<string, unknown>)[key] = value;
  }
  return after;
}

async function roundTrip(template: RecorderTemplate, draft: CalibrationRecord) {
  const { record, buffer } = await exportDraft(template, draft);
  const filled = await typeIntoFile(buffer, performedByEdit);
  const read = await readExcelRecorderWorkbook(filled);
  if (!read.ok) throw new Error(`read failed: ${JSON.stringify(read.problems)}`);
  const check = await checkExcelRecorderImport({
    file: read.file,
    record,
    template,
    job: JOB,
    standardOptions: STANDARD_OPTIONS,
    temperatureInstruments: TEMPERATURE_INSTRUMENTS,
    recordStandardEquipment: RECORD_STANDARD_EQUIPMENT,
  });
  return { record, read: read.file, check };
}

// ── GATE ─────────────────────────────────────────────────────────────────────

describe('Phase 95C GATE — export, read back with nothing typed, same Draft', () => {
  it('template WITHOUT directions: no refusals, no differences, fingerprint unchanged', async () => {
    const { record, check } = await roundTrip(PLAIN_TEMPLATE, PLAIN_RECORD);
    expect(check.refusals).toEqual([]);
    expect(check.differences).toEqual([]);
    expect(check.performedBy).toBe('Somchai');
    expect(check.recordRemark).toBe('');
    expect(check.draftUpdate).toBeDefined();
    const update = check.draftUpdate!;
    expect(Object.keys(update).sort()).toEqual(
      ['columnUnits', 'directions', 'environment', 'environmentInstrumentId', 'recordInputs', 'recordStandardIds', 'reportUnit', 'rows'],
    );
    const after = applyDraftUpdate(record, update);
    expect(await draftFingerprint(PLAIN_TEMPLATE, after)).toBe(await draftFingerprint(PLAIN_TEMPLATE, record));
  });

  it('template WITHOUT directions: every value comes back with the type the page stores', async () => {
    const { check } = await roundTrip(PLAIN_TEMPLATE, PLAIN_RECORD);
    const update = check.draftUpdate!;
    expect(update.rows).toEqual([
      { S_A: 10.5, S_STD: 'EQ1::E1', S_SEL: 'Up', X_T: 'g1' },
      { S_A: 20, S_STD: 'EQ2::E9', S_SEL: 'Down', X_T: 123 },
      { S_A: -0.25, S_STD: 'EQ1::E2', S_SEL: 10, X_T: 'TRUE' },
    ]);
    expect(update.recordInputs).toEqual({ INSP: true, CHK2: false, NOTE: 'hello', RES: '0.10' });
    expect(update.environment).toEqual([{ roundIndex: 1, temperatureC: 20.5 }, { roundIndex: 2, temperatureC: 21 }]);
    expect(update.environmentInstrumentId).toBe('CAL-TMP-001');
    expect(update.recordStandardIds).toEqual({ SW: 'CAL-ELC-001' });
    expect(update.reportUnit).toBe('kN');
    expect(update.columnUnits).toEqual({ S_A: 'kN' });
    expect(update.directions).toBeUndefined();
  });

  it('template WITH two directions: no refusals, no differences, fingerprint unchanged', async () => {
    const { record, check } = await roundTrip(DIRECTION_TEMPLATE, DIRECTION_RECORD);
    expect(check.refusals).toEqual([]);
    expect(check.differences).toEqual([]);
    expect(check.draftUpdate).toBeDefined();
    const after = applyDraftUpdate(record, check.draftUpdate!);
    expect(await draftFingerprint(DIRECTION_TEMPLATE, after)).toBe(await draftFingerprint(DIRECTION_TEMPLATE, record));
  });

  it('template WITH two directions: both directions come back whole, the unticked one included (F4)', async () => {
    const { check } = await roundTrip(DIRECTION_TEMPLATE, DIRECTION_RECORD);
    const update = check.draftUpdate!;
    expect(update.directions).toEqual({
      TEN: {
        rows: [
          { S_A: 1, S_STD: 'EQ1::E1', S_SEL: 'R1', S_T: 'ok' },
          { S_A: 2.5, S_STD: 'EQ1::E1', S_SEL: 'R2', S_T: null },
        ],
        reportUnit: 'N',
        uucResolution: '0.01',
        uucUnit: 'N',
        inputs: { Z1: '0.002', Z2: '-0.001' },
        remark: 'tension ok',
      },
      COM: { rows: [{ S_A: 2, S_STD: 'EQ2::E9', S_SEL: null, S_T: 'c' }], reportUnit: 'kN', inputs: { Z1: '0' } },
    });
    expect(update.rows).toEqual([]);
    expect(update.recordInputs).toEqual({ DT: true, DC: false, NOTE: 'n1', NUM: '5' });
    expect(update.environment).toEqual([{ roundIndex: 1, temperatureC: 22.5 }]);
  });
});
