/**
 * Phase 95C Task 3 — the reader's format checks, the import check's refusals
 * (R1-R10, C1-C4, the 95C reporting-unit ruling), the Job item differences,
 * and the Draft content it builds. Fixtures are the round-trip gate's
 * (phase95cExcelRecorderRoundTrip.test.ts), repeated here: every file is a
 * real 95B export, edited the way a user (or damage) would, then read back.
 */
import { describe, expect, it, vi } from 'vitest';
import ExcelJS from 'exceljs';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import type { CalibrationRecord, EquipmentRecord, ExcelExportInfo, Job, RecorderTemplate } from '../../types';
import type { StandardOption } from '../referenceStandardOptions';
import { buildExcelRecorderWorkbook, type ExcelCellMap, type ExcelInputTarget, type ExcelRecorderExportInput } from '../excelRecorder/excelRecorderWorkbook';
import { draftFingerprint } from '../excelRecorder/draftFingerprint';
import { readExcelRecorderWorkbook, type ExcelRecorderFile } from '../excelRecorder/excelRecorderReader';
import {
  checkExcelRecorderImport,
  isIsoCalendarDate,
  pageGridValue,
  type ExcelImportCheckInput,
  type ExcelImportCheckResult,
} from '../excelRecorder/excelRecorderImportCheck';

// ── Fixtures (as in the gate) ────────────────────────────────────────────────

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

const ITEM = {
  id: 'item1', name: 'UTM', manufacturer: 'Maker', model: 'M1', serialNumber: 'SN-9', assetTag: 'AT-9', accessories: 'Grips',
  machineLocation: 'Lab A', resolution: '0.1', unit: 'kN', certificateNumber: 'CERT-1', calibrationDate: '2026-12-08',
  calibrationMethods: 'ISO 7500-1', calibrationPoint: '', remark: '',
};

function makeJob(jobChanges: Record<string, unknown> = {}, itemChanges: Record<string, unknown> = {}): Job {
  return {
    id: 'jobDoc1',
    jobId: 'JOB-2026-001', title: 'Annual calibration', customerName: 'Acme', customerAddress: '1 Road',
    customerContact: 'Jane', customerEmail: 'j@a.test', customerPhone: '555', assignedStaff: 'uid-staff',
    startDate: '2026-12-01',
    equipment: [{ ...ITEM, ...itemChanges }],
    ...jobChanges,
  } as unknown as Job;
}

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

const PLAIN_RECORD = baseRecord({
  environment: [{ roundIndex: 1, temperatureC: 20.5 }, { roundIndex: 2, temperatureC: 21 }],
  rows: [
    { S_A: 10.5, S_STD: 'EQ1::E1', S_SEL: 'Up', S_F: 99, X_T: 'g1' },
    { S_A: 20, S_STD: 'EQ2::E9', S_SEL: 'Down', S_F: null, X_T: 123 },
    { S_A: -0.25, S_STD: 'EQ1::E2', S_SEL: 10, X_T: 'TRUE' },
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
      rows: [{ S_A: 1, S_STD: 'EQ1::E1', S_SEL: 'R1', S_T: 'ok' }],
      reportUnit: 'N',
      uucResolution: '0.01',
      uucUnit: 'N',
      inputs: { Z1: '0.002' },
      remark: 'tension ok',
    },
    COM: { rows: [{ S_A: 2 }] },
  },
});

// ── Helpers ──────────────────────────────────────────────────────────────────

type CellValue = ExcelJS.CellValue;

interface Exported {
  record: CalibrationRecord;
  buffer: ArrayBuffer;
}

async function exportDraft(template: RecorderTemplate, draft: CalibrationRecord): Promise<Exported> {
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

function metaRow(workbook: ExcelJS.Workbook, key: string): ExcelJS.Row {
  const sheet = workbook.getWorksheet('_meta')!;
  let found: ExcelJS.Row | undefined;
  sheet.eachRow((row) => {
    if (row.getCell(1).value === key) found = row;
  });
  if (!found) throw new Error(`no _meta ${key}`);
  return found;
}

function cellMapOf(workbook: ExcelJS.Workbook): ExcelCellMap {
  return JSON.parse(String(metaRow(workbook, 'cellMap').getCell(2).value)) as ExcelCellMap;
}

/** The address of the input cell for a target (matched on every field given). */
function inputAt(map: ExcelCellMap, target: Partial<ExcelInputTarget> & { kind: ExcelInputTarget['kind'] }) {
  const found = map.inputs.find((input) =>
    Object.entries(target).every(([k, v]) => (input.target as Record<string, unknown>)[k] === v),
  );
  if (!found) throw new Error(`no input ${JSON.stringify(target)}`);
  return { sheet: found.sheet, cell: found.cell };
}

/** The address of a grid body cell: row index from 0, column by key. */
function gridAt(map: ExcelCellMap, dir: string | null, rowIndex: number, key: string) {
  const grid = map.grids.find((g) => g.dir === dir)!;
  const column = grid.columns.find((c) => c.key === key)!;
  return { sheet: grid.sheet, cell: `${column.col}${grid.firstRow + rowIndex}` };
}

type Editor = (workbook: ExcelJS.Workbook, map: ExcelCellMap, set: (at: { sheet: string; cell: string }, value: CellValue) => void) => void;

/** Loads the file, fills Performed by (unless told not to), applies the edits, writes it again. */
async function edit(buffer: ArrayBuffer, editor?: Editor, options: { performedBy?: string | null } = {}): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const map = cellMapOf(workbook);
  const set = (at: { sheet: string; cell: string }, value: CellValue) => {
    workbook.getWorksheet(at.sheet)!.getCell(at.cell).value = value;
  };
  const performedBy = options.performedBy === undefined ? 'Somchai' : options.performedBy;
  set(inputAt(map, { kind: 'performedBy' }), performedBy);
  editor?.(workbook, map, set);
  return (await workbook.xlsx.writeBuffer()) as ArrayBuffer;
}

async function readOk(buffer: ArrayBuffer): Promise<ExcelRecorderFile> {
  const read = await readExcelRecorderWorkbook(buffer);
  if (!read.ok) throw new Error(`read failed: ${JSON.stringify(read.problems)}`);
  return read.file;
}

async function runCheck(
  template: RecorderTemplate,
  exported: Exported,
  editor?: Editor,
  overrides: Partial<ExcelImportCheckInput> = {},
  options: { performedBy?: string | null } = {},
): Promise<ExcelImportCheckResult> {
  const file = await readOk(await edit(exported.buffer, editor, options));
  return checkExcelRecorderImport({
    file,
    record: exported.record,
    template,
    job: makeJob(),
    standardOptions: STANDARD_OPTIONS,
    temperatureInstruments: TEMPERATURE_INSTRUMENTS,
    recordStandardEquipment: RECORD_STANDARD_EQUIPMENT,
    ...overrides,
  });
}

const codes = (result: ExcelImportCheckResult) => result.refusals.map((problem) => problem.code);

// ── Reader ───────────────────────────────────────────────────────────────────

describe('Phase 95C reader — format checks', () => {
  it('a file that is not an xlsx is refused (NOT_XLSX)', async () => {
    const result = await readExcelRecorderWorkbook(new TextEncoder().encode('hello, not a workbook'));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems.map((p) => p.code)).toEqual(['NOT_XLSX']);
  });

  it('a workbook without a _meta sheet is refused (NO_META_SHEET)', async () => {
    const workbook = new ExcelJS.Workbook();
    workbook.addWorksheet('Record').getCell('A1').value = 'x';
    const result = await readExcelRecorderWorkbook((await workbook.xlsx.writeBuffer()) as ArrayBuffer);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems.map((p) => p.code)).toEqual(['NO_META_SHEET']);
  });

  it('a wrong format is refused (WRONG_FORMAT)', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const buffer = await edit(exported.buffer, (wb) => {
      metaRow(wb, 'format').getCell(2).value = 'SOMETHING-ELSE';
    });
    const result = await readExcelRecorderWorkbook(buffer);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems.map((p) => p.code)).toEqual(['WRONG_FORMAT']);
  });

  it("formatVersion '2' is refused (WRONG_FORMAT_VERSION)", async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const buffer = await edit(exported.buffer, (wb) => {
      metaRow(wb, 'formatVersion').getCell(2).value = '2';
    });
    const result = await readExcelRecorderWorkbook(buffer);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems.map((p) => p.code)).toEqual(['WRONG_FORMAT_VERSION']);
  });

  it('a broken cellMap JSON is refused (BAD_META_JSON)', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const buffer = await edit(exported.buffer, (wb) => {
      metaRow(wb, 'cellMap').getCell(2).value = '{"inputs": [';
    });
    const result = await readExcelRecorderWorkbook(buffer);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problems.map((p) => p.code)).toEqual(['BAD_META_JSON']);
      expect(result.problems[0].message).toContain('cellMap');
    }
  });

  it('a missing _meta key is refused (META_KEY_MISSING)', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const buffer = await edit(exported.buffer, (wb) => {
      metaRow(wb, 'draftFingerprint').getCell(1).value = 'somethingElse';
    });
    const result = await readExcelRecorderWorkbook(buffer);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems.map((p) => p.code)).toEqual(['META_KEY_MISSING']);
  });

  it('a cellMap sheet that is not in the file, a bad address and an unknown list range are all listed', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const buffer = await edit(exported.buffer, (wb, map) => {
      const damaged: ExcelCellMap = JSON.parse(JSON.stringify(map));
      damaged.inputs[0].sheet = 'Gone';
      damaged.inputs[1].cell = 'B0';
      const listed = damaged.inputs.find((input) => input.list)!;
      listed.list = "'Lists'!$Z$2:$Z$3";
      metaRow(wb, 'cellMap').getCell(2).value = JSON.stringify(damaged);
    });
    const result = await readExcelRecorderWorkbook(buffer);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems.map((p) => p.code).sort()).toEqual(['BAD_CELL_ADDRESS', 'BAD_LIST_RANGE', 'SHEET_MISSING']);
  });

  it('a formula typed into an input cell is a cell problem naming sheet!cell (CELL_VALUE)', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    let at = { sheet: '', cell: '' };
    const buffer = await edit(exported.buffer, (_wb, map, set) => {
      at = inputAt(map, { kind: 'recordInput', id: 'NOTE' });
      set(at, { formula: 'B1&"x"', result: 'yx' } as CellValue);
    });
    const result = await readExcelRecorderWorkbook(buffer);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problems).toHaveLength(1);
      expect(result.problems[0]).toMatchObject({ code: 'CELL_VALUE', sheet: at.sheet, cell: at.cell });
      expect(result.problems[0].message).toContain(`${at.sheet}!${at.cell}: holds a formula`);
    }
  });

  it('a Date in an input cell is a cell problem (CELL_VALUE), never a guessed date text', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    let at = { sheet: '', cell: '' };
    const buffer = await edit(exported.buffer, (wb, map, set) => {
      at = inputAt(map, { kind: 'calibrationDate' });
      set(at, new Date(Date.UTC(2026, 11, 8)));
      // As Excel does when a date is typed or pasted: the cell takes a date format.
      // (A Date in a cell still formatted '@' is saved as its serial number and
      // reads back as that number, not as a date.)
      wb.getWorksheet(at.sheet)!.getCell(at.cell).numFmt = 'yyyy-mm-dd';
    });
    const result = await readExcelRecorderWorkbook(buffer);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problems.map((p) => p.code)).toEqual(['CELL_VALUE']);
      expect(result.problems[0].message).toContain(`${at.sheet}!${at.cell}: holds a date value`);
    }
  });

  it('every bad cell is listed, not only the first (C3)', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const buffer = await edit(exported.buffer, (_wb, map, set) => {
      set(inputAt(map, { kind: 'recordInput', id: 'NOTE' }), true);
      set(gridAt(map, null, 0, 'X_T'), { formula: '1+1', result: 2 } as CellValue);
      set(inputAt(map, { kind: 'envInstrument' }), 'Nope');
    });
    const result = await readExcelRecorderWorkbook(buffer);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems.map((p) => p.code).sort()).toEqual(['CELL_VALUE', 'CELL_VALUE', 'LABEL_NOT_IN_LIST']);
  });

  it('a label not in its list is a cell problem (LABEL_NOT_IN_LIST)', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    let at = { sheet: '', cell: '' };
    const buffer = await edit(exported.buffer, (_wb, map, set) => {
      at = gridAt(map, null, 0, 'S_SEL');
      set(at, 'Sideways');
    });
    const result = await readExcelRecorderWorkbook(buffer);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problems).toEqual([expect.objectContaining({ code: 'LABEL_NOT_IN_LIST', sheet: at.sheet, cell: at.cell })]);
    }
  });

  it('a dropdown label is turned into the value LIMS stores, outer spaces ignored', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const buffer = await edit(exported.buffer, (_wb, map, set) => {
      set(inputAt(map, { kind: 'recordInput', id: 'CHK2' }), '  Yes ');
      set(gridAt(map, null, 0, 'S_STD'), 'CAL-FRC-002 — 10-100 kN');
    });
    const file = await readOk(buffer);
    expect(file.inputs.find((i) => i.target.kind === 'recordInput' && i.target.id === 'CHK2')!.text).toBe('true');
    expect(file.grids[0].rows[0].find((c) => c.key === 'S_STD')!.text).toBe('EQ2::E9');
    expect(file.meta.templateVersion).toBe('4');
    expect(file.meta.context.item.serialNumber).toBe('SN-9');
  });

  it('a number cell (Excel turned the text cell into a number) is read back as its text', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const buffer = await edit(exported.buffer, (_wb, map, set) => {
      set(gridAt(map, null, 0, 'S_A'), 12.5);
      set(inputAt(map, { kind: 'recordInput', id: 'NOTE' }), 7);
    });
    const file = await readOk(buffer);
    expect(file.grids[0].rows[0].find((c) => c.key === 'S_A')!.text).toBe('12.5');
    expect(file.inputs.find((i) => i.target.kind === 'recordInput' && i.target.id === 'NOTE')!.text).toBe('7');
    const result = await checkExcelRecorderImport({
      file, record: exported.record, template: PLAIN_TEMPLATE, job: makeJob(),
      standardOptions: STANDARD_OPTIONS, temperatureInstruments: TEMPERATURE_INSTRUMENTS, recordStandardEquipment: RECORD_STANDARD_EQUIPMENT,
    });
    expect(result.refusals).toEqual([]);
    expect(result.draftUpdate!.rows[0].S_A).toBe(12.5);
    expect(result.draftUpdate!.recordInputs.NOTE).toBe('7');
  });

  it('rich text is read as its joined text', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const buffer = await edit(exported.buffer, (_wb, map, set) => {
      set(inputAt(map, { kind: 'recordInput', id: 'NOTE' }), { richText: [{ text: 'he' }, { text: 'llo!' }] } as CellValue);
    });
    const file = await readOk(buffer);
    expect(file.inputs.find((i) => i.target.kind === 'recordInput' && i.target.id === 'NOTE')!.text).toBe('hello!');
  });
});

// ── R1-R10 ───────────────────────────────────────────────────────────────────

describe('Phase 95C check — refusals R1-R10, each with its own code', () => {
  it('nothing typed but Performed by: no refusal, draftUpdate given', async () => {
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD));
    expect(result.refusals).toEqual([]);
    expect(result.draftUpdate).toBeDefined();
  });

  it('R1: a record that is no longer a Draft (RECORD_NOT_DRAFT)', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const result = await runCheck(PLAIN_TEMPLATE, exported, undefined, { record: { ...exported.record, status: 'committed' } });
    expect(codes(result)).toEqual(['RECORD_NOT_DRAFT']);
    expect(result.draftUpdate).toBeUndefined();
  });

  it('R2: a file made for another record / Job / item / template (WRONG_RECORD, one per id)', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const other = { ...exported.record, id: 'REC-2', jobId: 'jobDoc2', itemId: 'item2', templateId: 'T2' };
    const result = await runCheck(PLAIN_TEMPLATE, exported, undefined, {
      record: other,
      job: { ...makeJob(), equipment: [{ ...ITEM, id: 'item2' }] } as unknown as Job,
    });
    expect(codes(result)).toEqual(['WRONG_RECORD', 'WRONG_RECORD', 'WRONG_RECORD', 'WRONG_RECORD']);
    expect(result.draftUpdate).toBeUndefined();
  });

  it('R3: another template version (TEMPLATE_VERSION_MISMATCH)', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const result = await runCheck(PLAIN_TEMPLATE, exported, undefined, { record: { ...exported.record, templateVersion: 5 } });
    expect(codes(result)).toEqual(['TEMPLATE_VERSION_MISMATCH']);
  });

  it('R4: the Draft has no export, or a later one (NOT_LATEST_EXPORT)', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const { excelExport, ...withoutExport } = exported.record;
    const none = await runCheck(PLAIN_TEMPLATE, exported, undefined, { record: withoutExport as CalibrationRecord });
    expect(codes(none)).toEqual(['NOT_LATEST_EXPORT']);
    const later = await runCheck(PLAIN_TEMPLATE, exported, undefined, {
      record: { ...exported.record, excelExport: { ...excelExport!, exportId: 'exp-999' } },
    });
    expect(codes(later)).toEqual(['NOT_LATEST_EXPORT']);
  });

  it('R5: the file was already imported (ALREADY_IMPORTED)', async () => {
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), undefined, {
      alreadyImportedExportId: 'exp-123',
    });
    expect(codes(result)).toEqual(['ALREADY_IMPORTED']);
    const otherImported = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), undefined, {
      alreadyImportedExportId: 'exp-001',
    });
    expect(codes(otherImported)).toEqual([]);
  });

  it('R6: the Draft was changed in LIMS after the export (DRAFT_CHANGED, X3)', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const changed = { ...exported.record, recordInputs: { ...exported.record.recordInputs, NOTE: 'typed in LIMS later' } };
    const result = await runCheck(PLAIN_TEMPLATE, exported, undefined, { record: changed });
    expect(codes(result)).toEqual(['DRAFT_CHANGED']);
    expect(result.refusals[0].message).toContain('export again');
  });

  it('R7: the Job is not found, or the item is no longer in it (JOB_ITEM_NOT_FOUND)', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    expect(codes(await runCheck(PLAIN_TEMPLATE, exported, undefined, { job: null }))).toEqual(['JOB_ITEM_NOT_FOUND']);
    const noItem = { ...makeJob(), equipment: [{ ...ITEM, id: 'other' }] } as unknown as Job;
    expect(codes(await runCheck(PLAIN_TEMPLATE, exported, undefined, { job: noItem }))).toEqual(['JOB_ITEM_NOT_FOUND']);
  });

  it('R8: a changed serial number refuses, one refusal naming the field, file value and value now', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const result = await runCheck(PLAIN_TEMPLATE, exported, undefined, { job: makeJob({ title: 'New title' }, { serialNumber: 'SN-10' }) });
    expect(codes(result)).toEqual(['JOB_ITEM_CHANGED']);
    expect(result.refusals[0].message).toContain('Serial number: file "SN-9", now "SN-10"');
    expect(result.refusals[0].message).toContain('Job title: file "Annual calibration", now "New title"');
  });

  it('R8 / C1: a changed resolution, unit or calibration date of the Job item refuses', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    for (const change of [{ resolution: '0.5' }, { unit: 'N' }, { calibrationDate: '2026-12-10' }]) {
      const result = await runCheck(PLAIN_TEMPLATE, exported, undefined, { job: makeJob({}, change) });
      expect(codes(result)).toEqual(['JOB_ITEM_CHANGED']);
    }
  });

  it('R8 / C2: a changed certificate number, assigned staff or customer contact / email / phone does NOT refuse', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const job = makeJob(
      { assignedStaff: 'uid-other', customerContact: 'Bob', customerEmail: 'b@a.test', customerPhone: '999' },
      { certificateNumber: 'CERT-2' },
    );
    const result = await runCheck(PLAIN_TEMPLATE, exported, undefined, { job });
    expect(result.refusals).toEqual([]);
    expect(result.draftUpdate).toBeDefined();
  });

  it('R10 / C4: Performed by blank (PERFORMED_BY_BLANK) and Calibration date blank (CALIBRATION_DATE_BLANK)', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const noName = await runCheck(PLAIN_TEMPLATE, exported, undefined, {}, { performedBy: '   ' });
    expect(codes(noName)).toEqual(['PERFORMED_BY_BLANK']);
    const noDate = await runCheck(PLAIN_TEMPLATE, exported, (_wb, map, set) => set(inputAt(map, { kind: 'calibrationDate' }), null));
    expect(codes(noDate)).toEqual(['CALIBRATION_DATE_BLANK']);
    expect(noDate.draftUpdate).toBeUndefined();
  });

  it('two problems at once are both listed (R1 and R5), and draftUpdate is withheld', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const result = await runCheck(PLAIN_TEMPLATE, exported, undefined, {
      record: { ...exported.record, status: 'committed' },
      alreadyImportedExportId: 'exp-123',
    }, { performedBy: '' });
    expect(codes(result)).toEqual(['RECORD_NOT_DRAFT', 'ALREADY_IMPORTED', 'PERFORMED_BY_BLANK']);
    expect(result.draftUpdate).toBeUndefined();
  });
});

// ── R9 ───────────────────────────────────────────────────────────────────────

describe('Phase 95C check — R9 value problems (C3), every bad cell listed', () => {
  it('"abc" in a number grid cell (VALUE_NOT_NUMBER, names sheet!cell)', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    let at = { sheet: '', cell: '' };
    const result = await runCheck(PLAIN_TEMPLATE, exported, (_wb, map, set) => {
      at = gridAt(map, null, 1, 'S_A');
      set(at, 'abc');
    });
    expect(result.refusals).toEqual([expect.objectContaining({ code: 'VALUE_NOT_NUMBER', sheet: 'Data', cell: at.cell })]);
    expect(result.refusals[0].message).toContain(`Data!${at.cell}`);
  });

  it('"1,5" in a temperature (VALUE_NOT_NUMBER)', async () => {
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), (_wb, map, set) => {
      set(inputAt(map, { kind: 'envTemperature', roundIndex: 2 }), '1,5');
    });
    expect(codes(result)).toEqual(['VALUE_NOT_NUMBER']);
  });

  it('number record inputs and direction inputs must be numbers too', async () => {
    const plain = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), (_wb, map, set) => {
      set(inputAt(map, { kind: 'recordInput', id: 'RES' }), 'ten');
    });
    expect(codes(plain)).toEqual(['VALUE_NOT_NUMBER']);
    const directions = await runCheck(DIRECTION_TEMPLATE, await exportDraft(DIRECTION_TEMPLATE, DIRECTION_RECORD), (_wb, map, set) => {
      set(inputAt(map, { kind: 'dirInput', dir: 'COM', id: 'Z2' }), '0.0.1');
    });
    expect(codes(directions)).toEqual(['VALUE_NOT_NUMBER']);
  });

  it('a temperature instrument removed from the list since the export (VALUE_NOT_ALLOWED)', async () => {
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), undefined, { temperatureInstruments: [] });
    expect(codes(result)).toEqual(['VALUE_NOT_ALLOWED']);
    expect(result.refusals[0].message).toContain('CAL-TMP-001');
  });

  it('a record standard now of another category (VALUE_NOT_ALLOWED, X7)', async () => {
    const recategorised = [{ id: 'CAL-ELC-001', name: 'Stopwatch A', category: 'FRC' }] as unknown as EquipmentRecord[];
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), undefined, {
      recordStandardEquipment: recategorised,
    });
    expect(codes(result)).toEqual(['VALUE_NOT_ALLOWED']);
    expect(result.refusals[0].message).toContain('Stopwatch');
  });

  it('an unknown standard key exported as "— not in the standard list" (VALUE_NOT_ALLOWED)', async () => {
    const draft = { ...PLAIN_RECORD, rows: [...PLAIN_RECORD.rows, { S_A: 30, S_STD: 'GONE::X' }] };
    const exported = await exportDraft(PLAIN_TEMPLATE, draft);
    const file = await readOk(await edit(exported.buffer));
    expect(file.grids[0].rows[3].find((c) => c.key === 'S_STD')!.text).toBe('GONE::X');
    const result = await runCheck(PLAIN_TEMPLATE, exported);
    expect(codes(result)).toEqual(['VALUE_NOT_ALLOWED']);
    expect(result.refusals[0].message).toContain('GONE::X');
  });

  it('2026-02-30 as calibration date (VALUE_BAD_DATE)', async () => {
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), (_wb, map, set) => {
      set(inputAt(map, { kind: 'calibrationDate' }), '2026-02-30');
    });
    expect(codes(result)).toEqual(['VALUE_BAD_DATE']);
  });

  it('a Yes/No value that is neither (VALUE_NOT_ALLOWED)', async () => {
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), (_wb, map, set) => {
      set(inputAt(map, { kind: 'recordInput', id: 'CHK2' }), null);
    });
    expect(codes(result)).toEqual(['VALUE_NOT_ALLOWED']);
    expect(result.refusals[0].message).toContain('Yes or No');
  });

  it('a grid text the record page would not store as typed (VALUE_UNCLEAR)', async () => {
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), (_wb, map, set) => {
      set(gridAt(map, null, 0, 'X_T'), '5%');
      set(gridAt(map, null, 1, 'X_T'), '2026-12-08');
    });
    expect(codes(result)).toEqual(['VALUE_UNCLEAR', 'VALUE_UNCLEAR']);
  });

  it('cell map damage: a target the template does not have, and the same target twice (CELL_MAP_MISMATCH)', async () => {
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), (wb, map) => {
      const damaged: ExcelCellMap = JSON.parse(JSON.stringify(map));
      const note = damaged.inputs.find((i) => i.target.kind === 'recordInput' && i.target.id === 'NOTE')!;
      damaged.inputs.push({ ...note });
      const res = damaged.inputs.find((i) => i.target.kind === 'recordInput' && i.target.id === 'RES')!;
      res.target = { kind: 'recordInput', id: 'ZZZ' };
      metaRow(wb, 'cellMap').getCell(2).value = JSON.stringify(damaged);
    });
    expect(codes(result)).toEqual(['CELL_MAP_MISMATCH', 'CELL_MAP_MISMATCH', 'CELL_MAP_MISMATCH']);
    const messages = result.refusals.map((p) => p.message).join(' | ');
    expect(messages).toContain('the pinned template has no recordInput "ZZZ"');
    expect(messages).toContain('the file has recordInput "NOTE" twice');
    expect(messages).toContain('The file has no cell for recordInput "RES"');
  });

  it('a Reporting unit cleared in the file while the Draft has one (REPORT_UNIT_CLEARED, ruling 2026-12-08)', async () => {
    const cleared = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), (_wb, map, set) => {
      set(inputAt(map, { kind: 'reportUnit' }), null);
    });
    expect(codes(cleared)).toEqual(['REPORT_UNIT_CLEARED']);
    const { reportUnit, ...noUnit } = PLAIN_RECORD;
    void reportUnit;
    const neverSet = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, noUnit as CalibrationRecord));
    expect(neverSet.refusals).toEqual([]);
    expect(neverSet.draftUpdate!.reportUnit).toBeUndefined();
  });
});

// ── Differences ──────────────────────────────────────────────────────────────

describe('Phase 95C check — Job item differences (X9/X16), never refusals', () => {
  it('a calibration date changed in the file gives one difference', async () => {
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), (_wb, map, set) => {
      set(inputAt(map, { kind: 'calibrationDate' }), ' 2026-12-09 ');
    });
    expect(result.refusals).toEqual([]);
    expect(result.differences).toEqual([
      expect.objectContaining({ field: 'calibrationDate', fileValue: '2026-12-09', jobItemValue: '2026-12-08', sheet: 'Record' }),
    ]);
  });

  it('without directions, a resolution / unit changed in the file are listed (a blank too)', async () => {
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), (_wb, map, set) => {
      set(inputAt(map, { kind: 'uucResolution' }), '0.01');
      set(inputAt(map, { kind: 'uucUnit' }), null);
    });
    expect(result.refusals).toEqual([]);
    expect(result.differences.map((d) => [d.field, d.fileValue, d.jobItemValue])).toEqual([
      ['uucResolution', '0.01', '0.1'],
      ['uucUnit', '', 'kN'],
    ]);
  });

  it("with directions, a direction's own resolution / unit are never listed", async () => {
    const result = await runCheck(DIRECTION_TEMPLATE, await exportDraft(DIRECTION_TEMPLATE, DIRECTION_RECORD), (_wb, map, set) => {
      set(inputAt(map, { kind: 'dirUucResolution', dir: 'TEN' }), '0.5');
      set(inputAt(map, { kind: 'dirUucUnit', dir: 'COM' }), 'kgF');
    });
    expect(result.refusals).toEqual([]);
    expect(result.differences).toEqual([]);
    expect(result.draftUpdate!.directions!.TEN.uucResolution).toBe('0.5');
    expect(result.draftUpdate!.directions!.COM.uucUnit).toBe('kgF');
  });
});

// ── Draft content ────────────────────────────────────────────────────────────

describe('Phase 95C check — the Draft content it builds', () => {
  it('rows: a blank row between two data rows is dropped (X15)', async () => {
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), (_wb, map, set) => {
      for (const key of ['S_A', 'S_STD', 'S_SEL', 'X_T']) set(gridAt(map, null, 1, key), null);
    });
    expect(result.refusals).toEqual([]);
    expect(result.draftUpdate!.rows.map((row) => row.S_A)).toEqual([10.5, -0.25]);
  });

  it('rows: spare rows typed are imported in order, the blank spare rows between them dropped', async () => {
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), (_wb, map, set) => {
      set(gridAt(map, null, 3, 'S_A'), '30');
      set(gridAt(map, null, 7, 'S_A'), '40.0');
      set(gridAt(map, null, 7, 'X_T'), 'last');
    });
    expect(result.refusals).toEqual([]);
    expect(result.draftUpdate!.rows).toEqual([
      { S_A: 10.5, S_STD: 'EQ1::E1', S_SEL: 'Up', X_T: 'g1' },
      { S_A: 20, S_STD: 'EQ2::E9', S_SEL: 'Down', X_T: 123 },
      { S_A: -0.25, S_STD: 'EQ1::E2', S_SEL: 10, X_T: 'TRUE' },
      { S_A: 30, S_STD: null, S_SEL: null, X_T: null },
      { S_A: 40, S_STD: null, S_SEL: null, X_T: 'last' },
    ]);
  });

  it('rows: an all-blank grid gives [] (the fingerprint treats it as the page\'s one blank row)', async () => {
    const exported = await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD);
    const result = await runCheck(PLAIN_TEMPLATE, exported, (_wb, map, set) => {
      for (let r = 0; r < 3; r++) for (const key of ['S_A', 'S_STD', 'S_SEL', 'X_T']) set(gridAt(map, null, r, key), null);
    });
    expect(result.refusals).toEqual([]);
    expect(result.draftUpdate!.rows).toEqual([]);
    const blankRowDraft = { ...exported.record, rows: [{ S_A: null, S_STD: null, S_SEL: null, X_T: null }] };
    expect(await draftFingerprint(PLAIN_TEMPLATE, { ...exported.record, rows: [] })).toBe(await draftFingerprint(PLAIN_TEMPLATE, blankRowDraft));
  });

  it('environment: a temperature in a round that is not required is dropped', async () => {
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), (_wb, map, set) => {
      set(inputAt(map, { kind: 'recordInput', id: 'INSP' }), 'No'); // round 1 needs INSP ticked
    });
    expect(result.refusals).toEqual([]);
    expect(result.draftUpdate!.recordInputs.INSP).toBe(false);
    expect(result.draftUpdate!.environment).toEqual([{ roundIndex: 2, temperatureC: 21 }]);
  });

  it('blank fields are cleared the way the page clears them', async () => {
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), (_wb, map, set) => {
      set(inputAt(map, { kind: 'recordInput', id: 'NOTE' }), null);
      set(inputAt(map, { kind: 'recordInput', id: 'RES' }), null);
      set(inputAt(map, { kind: 'envInstrument' }), null);
      set(inputAt(map, { kind: 'recordStandard', id: 'SW' }), null);
      set(inputAt(map, { kind: 'columnUnit', key: 'S_A' }), null);
      set(inputAt(map, { kind: 'envTemperature', roundIndex: 2 }), null);
      set(inputAt(map, { kind: 'remark' }), 'Customer asked for 3 points');
    });
    expect(result.refusals).toEqual([]);
    const update = result.draftUpdate!;
    expect(update.recordInputs).toEqual({ INSP: true, CHK2: false });
    expect(update.environmentInstrumentId).toBe('');
    expect(update.recordStandardIds).toEqual({ SW: '' });
    expect(update.columnUnits).toEqual({});
    expect(update.environment).toEqual([{ roundIndex: 1, temperatureC: 20.5 }]);
    expect(result.recordRemark).toBe('Customer asked for 3 points');
  });

  it('directions: cleared boxes are left out; a direction holding nothing is { rows: [] }', async () => {
    const result = await runCheck(DIRECTION_TEMPLATE, await exportDraft(DIRECTION_TEMPLATE, DIRECTION_RECORD), (_wb, map, set) => {
      set(gridAt(map, 'COM', 0, 'S_A'), null);
      for (const kind of ['dirReportUnit', 'dirUucResolution', 'dirUucUnit', 'dirRemark'] as const) set(inputAt(map, { kind, dir: 'TEN' }), null);
      set(inputAt(map, { kind: 'dirInput', dir: 'TEN', id: 'Z1' }), null);
    });
    expect(result.refusals).toEqual([]);
    expect(result.draftUpdate!.directions).toEqual({
      TEN: { rows: [{ S_A: 1, S_STD: 'EQ1::E1', S_SEL: 'R1', S_T: 'ok' }] },
      COM: { rows: [] },
    });
  });
});

describe('Phase 95C check — a value typed in Excel becomes what the page stores (Task 1a), per column type', () => {
  const typed = async (key: string, text: string) => {
    const result = await runCheck(PLAIN_TEMPLATE, await exportDraft(PLAIN_TEMPLATE, PLAIN_RECORD), (_wb, map, set) => {
      set(gridAt(map, null, 3, key), text);
      set(gridAt(map, null, 3, 'S_A'), key === 'S_A' ? text : '1');
    });
    expect(result.refusals).toEqual([]);
    return result.draftUpdate!.rows[3][key];
  };

  it('number column: "10.50" is stored as the number 10.5', async () => {
    expect(await typed('S_A', '10.50')).toBe(10.5);
    expect(await typed('S_A', ' -1e3 ')).toBe(-1000);
  });

  it('text column: "123" is stored as the number 123 (TREB parses every grid column), "abc" as text', async () => {
    expect(await typed('X_T', '123')).toBe(123);
    expect(await typed('X_T', 'abc ')).toBe('abc ');
    expect(await typed('X_T', 'true')).toBe('TRUE');
  });

  it('selection column: the picked label is stored as its choice ("10" as the number 10)', async () => {
    expect(await typed('S_SEL', 'Down')).toBe('Down');
    expect(await typed('S_SEL', '10')).toBe(10);
  });

  it('standard column: the picked label is stored as its composite key', async () => {
    expect(await typed('S_STD', 'CAL-FRC-002 — 10-100 kN')).toBe('EQ2::E9');
    expect(await typed('S_STD', 'CAL-FRC-001 — 1-10 N [EQ1::E2]')).toBe('EQ1::E2');
  });
});

describe('Phase 95C pageGridValue / isIsoCalendarDate', () => {
  it('converts what the page converts and refuses what it would not store as typed', () => {
    expect(pageGridValue('')).toEqual({ ok: true, value: null });
    expect(pageGridValue('0')).toEqual({ ok: true, value: 0 });
    expect(pageGridValue('.5')).toEqual({ ok: true, value: 0.5 });
    expect(pageGridValue('+2.')).toEqual({ ok: true, value: 2 });
    expect(pageGridValue('FALSE')).toEqual({ ok: true, value: 'FALSE' });
    expect(pageGridValue('SN-9')).toEqual({ ok: true, value: 'SN-9' });
    expect(pageGridValue('Run 1')).toEqual({ ok: true, value: 'Run 1' });
    for (const text of ['  ', "'12", 'NaN', 'Infinity', '0x10', '$5', '(5)', '5%', '1,000', '2i', '1+2i', '1-2', '12/08/2026', 'Dec 8 2026']) {
      expect(pageGridValue(text).ok, text).toBe(false);
    }
  });

  it('accepts only yyyy-mm-dd of a real calendar date', () => {
    expect(isIsoCalendarDate('2026-12-08')).toBe(true);
    expect(isIsoCalendarDate('2028-02-29')).toBe(true);
    expect(isIsoCalendarDate('2026-02-29')).toBe(false);
    expect(isIsoCalendarDate('2026-02-30')).toBe(false);
    expect(isIsoCalendarDate('2026-13-01')).toBe(false);
    expect(isIsoCalendarDate('08/12/2026')).toBe(false);
  });
});
