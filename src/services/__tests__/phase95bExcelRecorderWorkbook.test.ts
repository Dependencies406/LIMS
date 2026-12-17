/**
 * Phase 95B Task 3: the Excel Recorder workbook. Every assertion is made on a
 * copy written with writeBuffer() and loaded into a NEW ExcelJS.Workbook,
 * except where stated.
 */
import { describe, expect, it, vi } from 'vitest';
import ExcelJS from 'exceljs';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import type { CalibrationRecord, EquipmentRecord, ExcelExportInfo, RecorderTemplate } from '../../types';
import type { StandardOption } from '../referenceStandardOptions';
import {
  buildExcelRecorderWorkbook,
  directionSheetNames,
  excelRecorderFileName,
  MAX_CELL_CHARS,
  SPARE_ROW_COUNT,
  type ExcelCellMap,
  type ExcelRecorderExportInput,
} from '../excelRecorder/excelRecorderWorkbook';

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

/** Without directions; allowRowAdd; selectable unit; standard + selection columns; formula column. */
const PLAIN_TEMPLATE = {
  ...BASE_TEMPLATE,
  name: 'Force Plain',
  formCode: 'FM-CAL-07',
  formRevision: 'Rev.03',
  roundCount: 2,
  environmentRounds: [{ label: 'Start', requiredWhen: ['INSP'] }, {}],
  allowRowAdd: true,
  recordInputs: [
    { id: 'INSP', label: 'Machine inspected', type: 'checkbox', mustBeTicked: true },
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
        { id: 'SEL', label: 'Direction', order: 2, type: 'selection', choices: ['Up', 'Down'] },
        { id: 'F', label: 'FORMULA-COLUMN', order: 3, type: 'formula', expression: 'S_A * REPORT_TO_N' },
      ],
    },
    {
      id: 'X',
      label: 'Extra',
      order: 1,
      columns: [{ id: 'T', label: 'Gauge', order: 0, type: 'text', unitMode: 'fixed', unit: 'mm' }],
    },
  ],
} as unknown as RecorderTemplate;

/** Two directions; no allowRowAdd; direction inputs; a text block reading REMARK; no form code. */
const DIRECTION_TEMPLATE = {
  ...BASE_TEMPLATE,
  name: 'Force Directions',
  roundCount: 0,
  allowRowAdd: false,
  recordInputs: [
    { id: 'DT', label: 'Tension used', type: 'checkbox' },
    { id: 'DC', label: 'Compression used', type: 'checkbox' },
  ],
  directions: [
    { id: 'TEN', label: 'Tension', enabledBy: 'DT' },
    { id: 'COM', label: 'Compression', enabledBy: 'DC' },
  ],
  directionInputs: [{ id: 'Z1', label: 'Zero after Run 1' }],
  reportBlocks: [{ id: 'TX', label: 'Text', order: 0, kind: 'text', columns: [], defaultRowCount: 0, text: 'Remark: {REMARK}' }],
  sections: [
    {
      id: 'S',
      label: 'Readings',
      order: 0,
      columns: [
        { id: 'A', label: 'Applied', order: 0, type: 'number' },
        { id: 'F', label: 'FORMULA-COLUMN', order: 1, type: 'formula', expression: 'S_A / REPORT_TO_N' },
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
    name: 'UTM', manufacturer: 'Maker', model: 'M1', serialNumber: 'SN-9', assetTag: 'AT-9', accessories: '',
    machineLocation: 'Lab A', resolution: '0.1', unit: 'kN', certificateNumber: 'CERT-1', calibrationDate: '2026-12-08',
    calibrationMethods: '',
  },
};

function baseRecord(overrides: Partial<CalibrationRecord>): CalibrationRecord {
  return {
    id: 'REC-1',
    jobId: 'jobDoc1',
    itemId: 'item1',
    equipmentTypeId: 'ET1',
    templateId: 'T1',
    templateVersion: 4,
    contextSnapshot: { ...CONTEXT, capturedAt: new Date(0) },
    environment: [],
    rows: [],
    summary: {},
    status: 'draft',
    createdAt: new Date(0),
    createdBy: 'u1',
    ...overrides,
  };
}

const PLAIN_RECORD = baseRecord({
  environment: [{ roundIndex: 1, temperatureC: 20.5 }],
  rows: [
    { S_A: '10.50', S_STD: 'EQ1::E1', S_SEL: 'Up', S_F: 99, X_T: 'g1' },
    { S_A: '', S_STD: null, S_SEL: null },
    { S_A: '20', S_STD: 'GONE::X', X_T: null },
    {},
  ],
  recordInputs: { INSP: true, NOTE: 'hello', RES: '0.10' },
  environmentInstrumentId: 'CAL-TMP-001',
  recordStandardIds: { SW: 'CAL-ELC-001' },
  reportUnit: 'kN',
  columnUnits: { S_A: 'kN' },
});

const DIRECTION_RECORD = baseRecord({
  recordInputs: { DT: true },
  directions: {
    TEN: { rows: [{ S_A: '1.0' }], reportUnit: 'N', uucResolution: '0.01', inputs: { Z1: '0.002' }, remark: 'tension ok' },
    COM: { rows: [{ S_A: '2' }, {}] },
  },
});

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

const INFO: ExcelExportInfo = {
  exportId: 'exp-123',
  exportedAt: '2026-12-08T03:04:05.000Z',
  exportedBy: 'uid-1',
  exportedByName: 'Tech One',
  templateVersion: 4,
  draftFingerprint: 'A'.repeat(64),
  formatVersion: 1,
};

function input(template: RecorderTemplate, record: CalibrationRecord): ExcelRecorderExportInput {
  return {
    template,
    record,
    context: CONTEXT,
    assignedStaffName: 'Staff Person',
    company: {
      id: 'c', companyName: 'Lab Co', address: { street: '9 Street', city: 'Bangkok', state: '', postalCode: '10110', country: 'TH' },
      contactInfo: { phone: '02-000', email: 'lab@co.test' }, createdAt: new Date(0), updatedAt: new Date(0), updatedBy: 'u',
    },
    standardOptions: STANDARD_OPTIONS,
    temperatureInstruments: TEMPERATURE_INSTRUMENTS,
    recordStandardEquipment: RECORD_STANDARD_EQUIPMENT,
    info: INFO,
  };
}

async function roundTrip(workbook: ExcelJS.Workbook): Promise<ExcelJS.Workbook> {
  const buffer = await workbook.xlsx.writeBuffer();
  const loaded = new ExcelJS.Workbook();
  await loaded.xlsx.load(buffer as ArrayBuffer);
  return loaded;
}

function text(cell: ExcelJS.Cell): string {
  const v = cell.value;
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'object' && 'richText' in v) return v.richText.map((r) => r.text).join('');
  return String(v);
}

function meta(wb: ExcelJS.Workbook): Record<string, string> {
  const sheet = wb.getWorksheet('_meta')!;
  const out: Record<string, string> = {};
  sheet.eachRow((row) => {
    out[text(row.getCell(1))] = text(row.getCell(2));
  });
  return out;
}

/** The values of a range like 'Lists'!$C$2:$C$5. */
function rangeValues(wb: ExcelJS.Workbook, range: string): string[] {
  const m = /^'([^']+)'!\$([A-Z]+)\$(\d+):\$([A-Z]+)\$(\d+)$/.exec(range);
  if (!m) throw new Error(`bad range ${range}`);
  const sheet = wb.getWorksheet(m[1])!;
  const values: string[] = [];
  for (let r = Number(m[3]); r <= Number(m[5]); r++) values.push(text(sheet.getCell(`${m[2]}${r}`)));
  return values;
}

/** Every cell address the cellMap lists: inputs, and every body cell of every grid. */
function mapCells(map: ExcelCellMap): Array<{ sheet: string; cell: string; list?: string }> {
  const cells: Array<{ sheet: string; cell: string; list?: string }> = map.inputs.map((i) => ({ sheet: i.sheet, cell: i.cell, list: i.list }));
  for (const grid of map.grids) {
    for (let r = 0; r < grid.rowCount; r++) {
      for (const col of grid.columns) cells.push({ sheet: grid.sheet, cell: `${col.col}${grid.firstRow + r}`, list: col.list });
    }
  }
  return cells;
}

function inputCell(map: ExcelCellMap, predicate: (t: ExcelCellMap['inputs'][number]['target']) => boolean) {
  const found = map.inputs.find((i) => predicate(i.target));
  if (!found) throw new Error('input not in cellMap');
  return found;
}

function allTexts(sheet: ExcelJS.Worksheet): string[] {
  const texts: string[] = [];
  sheet.eachRow({ includeEmpty: false }, (row) => row.eachCell({ includeEmpty: false }, (cell) => texts.push(text(cell))));
  return texts;
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('Phase 95B Excel Recorder workbook — template without directions', () => {
  it('has the sheets Record, Data, Lists, _meta in order, the last two veryHidden', async () => {
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(PLAIN_TEMPLATE, PLAIN_RECORD)));
    expect(wb.worksheets.map((s) => s.name)).toEqual(['Record', 'Data', 'Lists', '_meta']);
    expect(wb.worksheets.map((s) => s.state)).toEqual(['visible', 'visible', 'veryHidden', 'veryHidden']);
  });

  it('has no formula column header on any sheet', async () => {
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(PLAIN_TEMPLATE, PLAIN_RECORD)));
    for (const name of ['Record', 'Data', 'Lists']) {
      expect(allTexts(wb.getWorksheet(name)!).some((t) => t.includes('FORMULA-COLUMN'))).toBe(false);
    }
    const map = JSON.parse(meta(wb).cellMap) as ExcelCellMap;
    expect(map.grids[0].columns.map((c) => c.key)).toEqual(['S_A', 'S_STD', 'S_SEL', 'X_T']);
  });

  it('every cellMap cell is unlocked, numFmt @, and a string or blank', async () => {
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(PLAIN_TEMPLATE, PLAIN_RECORD)));
    const map = JSON.parse(meta(wb).cellMap) as ExcelCellMap;
    const cells = mapCells(map);
    expect(cells.length).toBeGreaterThan(20);
    for (const { sheet, cell } of cells) {
      const c = wb.getWorksheet(sheet)!.getCell(cell);
      expect(c.protection?.locked, `${sheet}!${cell}`).toBe(false);
      expect(c.numFmt, `${sheet}!${cell}`).toBe('@');
      expect(c.value === null || typeof c.value === 'string', `${sheet}!${cell}`).toBe(true);
    }
  });

  it('input cells hold the Draft values as strings exactly as stored ("10.50" stays "10.50")', async () => {
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(PLAIN_TEMPLATE, PLAIN_RECORD)));
    const map = JSON.parse(meta(wb).cellMap) as ExcelCellMap;
    const grid = map.grids[0];
    const data = wb.getWorksheet('Data')!;
    const col = (key: string) => grid.columns.find((c) => c.key === key)!.col;
    expect(data.getCell(`${col('S_A')}${grid.firstRow}`).value).toBe('10.50');
    expect(data.getCell(`${col('S_SEL')}${grid.firstRow}`).value).toBe('Up');
    expect(data.getCell(`${col('X_T')}${grid.firstRow}`).value).toBe('g1');
    expect(data.getCell(`${col('S_A')}${grid.firstRow + 2}`).value).toBe('20');
    expect(data.getCell(`${col('S_A')}${grid.firstRow + 1}`).value).toBe(null);

    const rec = wb.getWorksheet('Record')!;
    const at = (predicate: Parameters<typeof inputCell>[1]) => rec.getCell(inputCell(map, predicate).cell).value;
    expect(at((t) => t.kind === 'recordInput' && t.id === 'RES')).toBe('0.10');
    expect(at((t) => t.kind === 'recordInput' && t.id === 'NOTE')).toBe('hello');
    expect(at((t) => t.kind === 'recordInput' && t.id === 'INSP')).toBe('Yes');
    expect(at((t) => t.kind === 'envTemperature' && t.roundIndex === 1)).toBe('20.5');
    expect(at((t) => t.kind === 'envTemperature' && t.roundIndex === 2)).toBe(null);
    expect(at((t) => t.kind === 'envInstrument')).toBe('CAL-TMP-001 — Thermometer');
    expect(at((t) => t.kind === 'recordStandard' && t.id === 'SW')).toBe('CAL-ELC-001 — Stopwatch A');
    expect(at((t) => t.kind === 'reportUnit')).toBe('kN');
    expect(at((t) => t.kind === 'columnUnit' && t.key === 'S_A')).toBe('kN');
    expect(at((t) => t.kind === 'calibrationDate')).toBe('2026-12-08');
    expect(at((t) => t.kind === 'uucResolution')).toBe('0.1');
    expect(at((t) => t.kind === 'uucUnit')).toBe('kN');
    expect(at((t) => t.kind === 'performedBy')).toBe(null);
    expect(at((t) => t.kind === 'remark')).toBe(null);
  });

  it('a sample of label cells are locked', async () => {
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(PLAIN_TEMPLATE, PLAIN_RECORD)));
    const rec = wb.getWorksheet('Record')!;
    const labels = ['Job ID', 'Serial number', 'Assigned staff', 'Performed by', 'Form code', 'Export ID'];
    let checked = 0;
    rec.eachRow((row) => {
      const a = row.getCell(1);
      if (labels.includes(text(a))) {
        expect(a.protection?.locked, text(a)).not.toBe(false);
        checked++;
        if (text(a) !== 'Performed by') expect(row.getCell(2).protection?.locked, `${text(a)} value`).not.toBe(false);
      }
    });
    expect(checked).toBe(labels.length);
    const map = JSON.parse(meta(wb).cellMap) as ExcelCellMap;
    const grid = map.grids[0];
    const data = wb.getWorksheet('Data')!;
    expect(data.getCell(`A${grid.firstRow - 1}`).protection?.locked).not.toBe(false);
    expect(text(data.getCell(`A${grid.firstRow - 1}`))).toBe('Applied');
    expect(text(data.getCell(`D${grid.firstRow - 1}`))).toBe('Gauge (mm)');
  });

  it('every visible sheet is protected, allowing only cell selection, with no password', async () => {
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(PLAIN_TEMPLATE, PLAIN_RECORD)));
    for (const sheet of wb.worksheets.filter((s) => s.state === 'visible')) {
      const p = (sheet as unknown as { sheetProtection: Record<string, unknown> | null }).sheetProtection;
      expect(p?.sheet, sheet.name).toBe(true);
      expect(p?.selectLockedCells, sheet.name).not.toBe(false);
      expect(p?.selectUnlockedCells, sheet.name).not.toBe(false);
      expect(p?.hashValue, sheet.name).toBeUndefined();
    }
  });

  it('each dropdown cell has a list validation whose Lists range holds the expected labels', async () => {
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(PLAIN_TEMPLATE, PLAIN_RECORD)));
    const map = JSON.parse(meta(wb).cellMap) as ExcelCellMap;
    for (const { sheet, cell, list } of mapCells(map)) {
      const validation = wb.getWorksheet(sheet)!.getCell(cell).dataValidation;
      if (list) {
        expect(validation?.type, `${sheet}!${cell}`).toBe('list');
        expect(validation?.formulae?.[0], `${sheet}!${cell}`).toBe(list);
      } else {
        expect(validation, `${sheet}!${cell}`).toBeFalsy();
      }
    }
    const listOf = (predicate: Parameters<typeof inputCell>[1]) => rangeValues(wb, inputCell(map, predicate).list!);
    expect(listOf((t) => t.kind === 'recordInput' && t.id === 'INSP')).toEqual(['Yes', 'No']);
    expect(listOf((t) => t.kind === 'envInstrument')).toEqual(['CAL-TMP-001 — Thermometer']);
    expect(listOf((t) => t.kind === 'recordStandard' && t.id === 'SW')).toEqual(['CAL-ELC-001 — Stopwatch A']);
    expect(listOf((t) => t.kind === 'reportUnit')).toEqual(['N', 'kN', 'kgF', 'gF']);
    expect(listOf((t) => t.kind === 'columnUnit' && t.key === 'S_A')).toEqual(['N', 'kN']);
    const grid = map.grids[0];
    expect(rangeValues(wb, grid.columns.find((c) => c.key === 'S_SEL')!.list!)).toEqual(['Up', 'Down']);
    // The value column beside each label column holds what LIMS stores.
    const yesNo = inputCell(map, (t) => t.kind === 'recordInput' && t.id === 'INSP').list!;
    expect(rangeValues(wb, yesNo.replace(/\$A\$/g, '$B$'))).toEqual(['true', 'false']);
  });

  it('duplicate standard labels are made unique; an unknown stored key is still listed and shown', async () => {
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(PLAIN_TEMPLATE, PLAIN_RECORD)));
    const map = JSON.parse(meta(wb).cellMap) as ExcelCellMap;
    const grid = map.grids[0];
    const std = grid.columns.find((c) => c.key === 'S_STD')!;
    const labels = rangeValues(wb, std.list!);
    expect(labels).toEqual([
      'CAL-FRC-001 — 1-10 N [EQ1::E1]',
      'CAL-FRC-001 — 1-10 N [EQ1::E2]',
      'CAL-FRC-002 — 10-100 kN',
      'GONE::X — not in the standard list',
    ]);
    expect(new Set(labels).size).toBe(labels.length);
    const data = wb.getWorksheet('Data')!;
    expect(data.getCell(`${std.col}${grid.firstRow}`).value).toBe('CAL-FRC-001 — 1-10 N [EQ1::E1]');
    expect(data.getCell(`${std.col}${grid.firstRow + 2}`).value).toBe('GONE::X — not in the standard list');
  });

  it(`adds ${SPARE_ROW_COUNT} spare rows when allowRowAdd (trailing blank rows trimmed first)`, async () => {
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(PLAIN_TEMPLATE, PLAIN_RECORD)));
    const map = JSON.parse(meta(wb).cellMap) as ExcelCellMap;
    expect(map.grids[0].rowCount).toBe(3 + SPARE_ROW_COUNT);
    const data = wb.getWorksheet('Data')!;
    const last = map.grids[0].firstRow + map.grids[0].rowCount - 1;
    expect(data.getCell(`A${last}`).protection?.locked).toBe(false);
    expect(data.getCell(`A${last + 1}`).protection?.locked).not.toBe(false);
  });

  it('prints form code and revision when set', async () => {
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(PLAIN_TEMPLATE, PLAIN_RECORD)));
    const rec = wb.getWorksheet('Record')!;
    const valueOf = (label: string) => {
      let found: string | undefined;
      rec.eachRow((row) => { if (text(row.getCell(1)) === label) found = text(row.getCell(2)); });
      return found;
    };
    expect(valueOf('Form code')).toBe('FM-CAL-07');
    expect(valueOf('Revision')).toBe('Rev.03');
    expect(valueOf('Template version')).toBe('Version 4');
    expect(valueOf('Exported by')).toBe('Tech One');
    expect(valueOf('Assigned staff')).toBe('Staff Person');
    expect(text(rec.getCell('A1'))).toBe('Lab Co');
  });

  it('_meta holds the input values, the context and the cell map', async () => {
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(PLAIN_TEMPLATE, PLAIN_RECORD)));
    const m = meta(wb);
    expect(m.format).toBe('LIMS-EXCEL-RECORDER');
    expect(m.formatVersion).toBe('1');
    expect(m.exportId).toBe(INFO.exportId);
    expect(m.draftFingerprint).toBe(INFO.draftFingerprint);
    expect(m.recordId).toBe('REC-1');
    expect(m.jobId).toBe('jobDoc1');
    expect(m.itemId).toBe('item1');
    expect(m.templateId).toBe('T1');
    expect(m.templateVersion).toBe('4');
    expect(m.exportedAt).toBe(INFO.exportedAt);
    expect(m.exportedBy).toBe(INFO.exportedBy);
    expect(JSON.parse(m.context)).toEqual({ job: CONTEXT.job, item: CONTEXT.item });
    const map = JSON.parse(m.cellMap) as ExcelCellMap;
    expect(map.grids).toHaveLength(1);
    expect(map.grids[0].dir).toBeNull();
    expect(map.inputs.map((i) => i.target.kind)).toEqual([
      'performedBy', 'calibrationDate', 'uucResolution', 'uucUnit',
      'recordInput', 'recordInput', 'recordInput',
      'envTemperature', 'envTemperature', 'envInstrument',
      'recordStandard', 'reportUnit', 'columnUnit', 'remark',
    ]);
  });
});

describe('Phase 95B Excel Recorder workbook — template with two directions', () => {
  it('has one sheet per direction, Record first, Lists and _meta veryHidden', async () => {
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(DIRECTION_TEMPLATE, DIRECTION_RECORD)));
    expect(wb.worksheets.map((s) => s.name)).toEqual(['Record', 'Tension', 'Compression', 'Lists', '_meta']);
    expect(wb.worksheets.map((s) => s.state)).toEqual(['visible', 'visible', 'visible', 'veryHidden', 'veryHidden']);
    for (const sheet of wb.worksheets.filter((s) => s.state === 'visible')) {
      expect((sheet as unknown as { sheetProtection: { sheet?: boolean } }).sheetProtection?.sheet, sheet.name).toBe(true);
    }
  });

  it('no spare rows without allowRowAdd; each direction its own trimmed rows', async () => {
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(DIRECTION_TEMPLATE, DIRECTION_RECORD)));
    const map = JSON.parse(meta(wb).cellMap) as ExcelCellMap;
    expect(map.grids.map((g) => [g.sheet, g.dir, g.rowCount])).toEqual([
      ['Tension', 'TEN', 1],
      ['Compression', 'COM', 1],
    ]);
    const ten = wb.getWorksheet('Tension')!;
    expect(ten.getCell(`A${map.grids[0].firstRow}`).value).toBe('1.0');
    expect(allTexts(ten).some((t) => t.includes('FORMULA-COLUMN'))).toBe(false);
  });

  it('direction inputs, overrides, reporting unit and remark are input cells prefilled from the direction', async () => {
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(DIRECTION_TEMPLATE, DIRECTION_RECORD)));
    const map = JSON.parse(meta(wb).cellMap) as ExcelCellMap;
    const value = (predicate: Parameters<typeof inputCell>[1]) => {
      const found = inputCell(map, predicate);
      const cell = wb.getWorksheet(found.sheet)!.getCell(found.cell);
      expect(cell.protection?.locked).toBe(false);
      return cell.value;
    };
    expect(value((t) => t.kind === 'dirReportUnit' && t.dir === 'TEN')).toBe('N');
    expect(value((t) => t.kind === 'dirUucResolution' && t.dir === 'TEN')).toBe('0.01');
    expect(value((t) => t.kind === 'dirUucUnit' && t.dir === 'TEN')).toBe(null);
    expect(value((t) => t.kind === 'dirInput' && t.dir === 'TEN' && t.id === 'Z1')).toBe('0.002');
    expect(value((t) => t.kind === 'dirRemark' && t.dir === 'TEN')).toBe('tension ok');
    expect(value((t) => t.kind === 'dirRemark' && t.dir === 'COM')).toBe(null);
    expect(value((t) => t.kind === 'recordInput' && t.id === 'DT')).toBe('Yes');
    expect(value((t) => t.kind === 'recordInput' && t.id === 'DC')).toBe('No');
    // With directions, the record-level UUC, reporting unit and remark are not inputs.
    expect(map.inputs.some((i) => ['uucResolution', 'uucUnit', 'reportUnit', 'remark'].includes(i.target.kind))).toBe(false);
  });

  it('leaves form code and revision blank when the template has none', async () => {
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(DIRECTION_TEMPLATE, DIRECTION_RECORD)));
    const rec = wb.getWorksheet('Record')!;
    const found: Record<string, unknown> = {};
    rec.eachRow((row) => {
      const label = text(row.getCell(1));
      if (label === 'Form code' || label === 'Revision') found[label] = row.getCell(2).value;
    });
    expect(found).toEqual({ 'Form code': null, Revision: null });
  });

  it('shows no direction Remark when no text block prints REMARK (as DirectionPanel), nor UUC boxes when hidden', async () => {
    const template = { ...DIRECTION_TEMPLATE, reportBlocks: [], hideDirectionUucBoxes: true } as RecorderTemplate;
    const wb = await roundTrip(buildExcelRecorderWorkbook(input(template, DIRECTION_RECORD)));
    const map = JSON.parse(meta(wb).cellMap) as ExcelCellMap;
    const kinds = map.inputs.map((i) => i.target.kind);
    expect(kinds).not.toContain('dirRemark');
    expect(kinds).not.toContain('dirUucResolution');
    expect(kinds).not.toContain('dirUucUnit');
    expect(kinds).toContain('dirInput');
  });
});

describe('Phase 95B Excel Recorder workbook — guards and names', () => {
  it(`throws a clear error when a value is over ${MAX_CELL_CHARS} characters`, () => {
    const record = baseRecord({
      ...DIRECTION_RECORD,
      directions: { TEN: { rows: [], remark: 'x'.repeat(MAX_CELL_CHARS + 1) } },
    });
    expect(() => buildExcelRecorderWorkbook(input(DIRECTION_TEMPLATE, record))).toThrow(/at most 32767/);
  });

  it('accepts a value of exactly the limit', () => {
    const record = baseRecord({
      ...DIRECTION_RECORD,
      directions: { TEN: { rows: [], remark: 'x'.repeat(MAX_CELL_CHARS) } },
    });
    expect(() => buildExcelRecorderWorkbook(input(DIRECTION_TEMPLATE, record))).not.toThrow();
  });

  it('direction sheet names: forbidden characters stripped, 31 characters, unique, never Record / Lists / _meta', () => {
    const names = directionSheetNames([
      { id: 'A', label: 'Ten/sion: [Run*1?]', enabledBy: 'X' },
      { id: 'B', label: 'Record', enabledBy: 'X' },
      { id: 'C', label: 'lists', enabledBy: 'X' },
      { id: 'D', label: 'x'.repeat(40), enabledBy: 'X' },
      { id: 'E', label: 'x'.repeat(40), enabledBy: 'X' },
      { id: 'F', label: '_meta', enabledBy: 'X' },
    ]);
    expect(names.get('A')).toBe('Tension Run1');
    expect(names.get('B')).toBe('Record (2)');
    expect(names.get('C')).toBe('lists (2)');
    expect(names.get('D')).toBe('x'.repeat(31));
    expect(names.get('E')).toBe(`${'x'.repeat(27)} (2)`);
    expect(names.get('F')).toBe('_meta (2)');
    for (const name of names.values()) expect(name.length).toBeLessThanOrEqual(31);
  });

  it('file name: ExcelRecorder_<jobId>_<serial>_<YYYYMMDD-HHmm>.xlsx, other characters replaced by _', () => {
    expect(excelRecorderFileName('JOB-2026/001', 'SN 9#ก', new Date(2026, 11, 8, 9, 5))).toBe(
      'ExcelRecorder_JOB-2026_001_SN_9___20261208-0905.xlsx',
    );
  });

  it('the in-memory workbook protects each visible sheet (sheetProtection set on return)', () => {
    const wb = buildExcelRecorderWorkbook(input(PLAIN_TEMPLATE, PLAIN_RECORD));
    for (const name of ['Record', 'Data']) {
      expect((wb.getWorksheet(name) as unknown as { sheetProtection: { sheet?: boolean } }).sheetProtection?.sheet).toBe(true);
    }
  });
});
