/**
 * Phase 95D1 — saving an Excel Recorder import.
 *
 * Task 1c GATE: the Draft written by the import (`draftWriteOf` inside one
 * transaction) is exactly the Draft `calibrationRecordService.updateDraftRecord`
 * writes from the same `draftUpdate`: same stored document, same mapped record.
 *
 * Fixtures copied from phase95cExcelRecorderRoundTrip.test.ts (that file is
 * not changed). The Draft lives in the fake Firestore in its stored form, so
 * the record the check sees is the one `getRecordById` maps.
 */
import { describe, expect, it, beforeEach, vi } from 'vitest';
import ExcelJS from 'exceljs';

// Fake Firestore + fake Storage behind '../firebase'. runTransaction, the
// upload and deleteObject are wrapped in vi.fn only to count calls (the fakes'
// own behaviour is unchanged).
vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  const { sharedFakeStorage } = await import('./fakeStorage');
  const firestore = createFakeFirestore();
  const fakeStorage = sharedFakeStorage();
  return {
    ...firestore,
    runTransaction: vi.fn(firestore.runTransaction),
    storage: fakeStorage.storage,
    storageRef: fakeStorage.storageRef,
    uploadBytesResumable: vi.fn(fakeStorage.uploadBytesResumable),
    deleteObject: vi.fn(fakeStorage.deleteObject),
  };
});

// fakeStorage has no getMetadata: a local one over the same objects, failing
// for a missing object with Firebase's code 'storage/object-not-found'.
vi.mock('firebase/storage', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  const { sharedFakeStorage } = await import('./fakeStorage');
  const fakeStorage = sharedFakeStorage();
  return {
    ...actual,
    getMetadata: vi.fn(async (ref: { fullPath: string; name: string }) => {
      const object = fakeStorage.readObject(ref.fullPath);
      if (!object) {
        throw Object.assign(new Error(`Firebase Storage: Object '${ref.fullPath}' does not exist. (storage/object-not-found)`), {
          code: 'storage/object-not-found',
        });
      }
      return {
        fullPath: ref.fullPath,
        name: ref.name,
        size: object.bytes.length,
        contentType: object.contentType,
        customMetadata: { ...object.customMetadata },
      };
    }),
  };
});

import { createHash } from 'node:crypto';
import { getMetadata } from 'firebase/storage';
import * as firebaseMock from '../firebase';
import { sharedFakeStorage } from './fakeStorage';
import type { CalibrationRecord, EquipmentRecord, ExcelExportInfo, Job, RecorderTemplate } from '../../types';
import type { StandardOption } from '../referenceStandardOptions';
import { calibrationRecordService, documentToRecord } from '../calibrationRecordService';
import { buildExcelRecorderWorkbook, type ExcelCellMap, type ExcelInputTarget, type ExcelRecorderExportInput } from '../excelRecorder/excelRecorderWorkbook';
import { draftFingerprint } from '../excelRecorder/draftFingerprint';
import { readExcelRecorderWorkbook } from '../excelRecorder/excelRecorderReader';
import { checkExcelRecorderImport, type DraftUpdate, type JobItemDifference } from '../excelRecorder/excelRecorderImportCheck';
import {
  draftWriteOf,
  EXCEL_IMPORT_MAX_BYTES,
  XLSX_CONTENT_TYPE,
  excelImportPathOf,
  importableDifferences,
  lastImportedExportId,
  prepareExcelImport,
  saveExcelImport,
} from '../excelRecorder/excelRecorderImportService';

type StoreEntry = { data: Record<string, any>; version: number };
const store = (firebaseMock as any).store as Map<string, StoreEntry>;
const fb = firebaseMock as any;
const fakeStorage = sharedFakeStorage();

beforeEach(() => {
  store.clear();
  fakeStorage.clear();
  vi.clearAllMocks();
});

// ── Fixtures (copied from the 95C round-trip test) ──────────────────────────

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

/** The Job document as stored (no id: the document id is jobDoc1), giving CONTEXT through buildContextSnapshot. */
const JOB_DOC = {
  jobId: 'JOB-2026-001', title: 'Annual calibration', customerName: 'Acme', customerAddress: '1 Road',
  customerContact: 'Jane', customerEmail: 'j@a.test', customerPhone: '555', assignedStaff: 'uid-staff',
  startDate: '2026-12-01',
  equipment: [
    {
      id: 'item0', name: 'Other machine', manufacturer: 'X', model: 'X1', serialNumber: 'SN-0', calibrationPoint: '',
      calibrationMethods: '', accessories: '', machineLocation: '', remark: '', resolution: '1', unit: 'N', calibrationDate: '2026-11-01',
    },
    {
      id: 'item1', name: 'UTM', manufacturer: 'Maker', model: 'M1', serialNumber: 'SN-9', assetTag: 'AT-9', accessories: 'Grips',
      machineLocation: 'Lab A', resolution: '0.1', unit: 'kN', certificateNumber: 'CERT-1', calibrationDate: '2026-12-08',
      calibrationMethods: 'ISO 7500-1', calibrationPoint: '', remark: '',
    },
  ],
};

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

/** One shared Timestamp-like value, so stored documents compare equal (same toDate function). */
const TS0 = { toDate: () => new Date(0) };

/** A Draft as stored in records/{id} (no id; Timestamps for the dates). */
type DraftDoc = Record<string, any>;

const BASE_DOC: DraftDoc = {
  jobId: 'jobDoc1', itemId: 'item1', equipmentTypeId: 'ET1', templateId: 'T1', templateVersion: 4,
  contextSnapshot: { job: { ...CONTEXT.job }, item: { ...CONTEXT.item }, capturedAt: TS0 },
  environment: [], rows: [], summary: {}, status: 'draft', createdAt: TS0, createdBy: 'u1',
};

/** Grid values as the page stores them (95C Task 1a). No reportUnit: an untouched blank box keeps it undefined. */
const PLAIN_DOC: DraftDoc = {
  ...BASE_DOC,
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
  columnUnits: { S_A: 'kN' },
};

const DIRECTION_DOC: DraftDoc = {
  ...BASE_DOC,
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
};

const RECORD_ID = 'REC-1';
const LISTS = {
  standardOptions: STANDARD_OPTIONS,
  temperatureInstruments: TEMPERATURE_INSTRUMENTS,
  recordStandardEquipment: RECORD_STANDARD_EQUIPMENT,
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function seedJob(doc: Record<string, any> = JOB_DOC) {
  store.set('jobs/jobDoc1', { data: { ...doc, equipment: doc.equipment.map((e: any) => ({ ...e })), createdAt: TS0, updatedAt: TS0 }, version: 0 });
}

/**
 * Stores the Draft, records an export of it (recordExcelExport, as the 95B
 * screen does) and builds the export file from the record as LIMS maps it.
 */
async function seedExportedDraft(template: RecorderTemplate, draftDoc: DraftDoc): Promise<{ record: CalibrationRecord; buffer: ArrayBuffer }> {
  store.set(`records/${RECORD_ID}`, { data: { ...draftDoc }, version: 0 });
  return exportCurrentDraft(template, 'exp-123');
}

/** Exports the stored Draft as it is now (a new export replaces the earlier one, as 95B does). */
async function exportCurrentDraft(template: RecorderTemplate, exportId: string): Promise<{ record: CalibrationRecord; buffer: ArrayBuffer }> {
  const loaded = (await calibrationRecordService.getRecordById(RECORD_ID))!;
  const info: ExcelExportInfo = {
    exportId,
    exportedAt: '2026-12-08T03:04:05.000Z',
    exportedBy: 'uid-1',
    exportedByName: 'Tech One',
    templateVersion: loaded.templateVersion,
    draftFingerprint: await draftFingerprint(template, loaded),
    formatVersion: 1,
  };
  await calibrationRecordService.recordExcelExport(RECORD_ID, info);
  const record = (await calibrationRecordService.getRecordById(RECORD_ID))!;
  const workbook = buildExcelRecorderWorkbook({
    template,
    record,
    context: CONTEXT,
    assignedStaffName: 'Staff Person',
    company: null,
    ...LISTS,
    info,
  });
  return { record, buffer: (await workbook.xlsx.writeBuffer()) as ArrayBuffer };
}

type Edit = { target: (t: ExcelInputTarget) => boolean; text: string | null };

const is = (kind: ExcelInputTarget['kind'], extra: Record<string, unknown> = {}) => (t: ExcelInputTarget) =>
  t.kind === kind && Object.entries(extra).every(([k, v]) => (t as Record<string, unknown>)[k] === v);

/** Loads the file, types each edit into the cell its target names, writes it again. */
async function typeIntoFile(buffer: ArrayBuffer, edits: Edit[]): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  let cellMapText = '';
  workbook.getWorksheet('_meta')!.eachRow((row) => {
    if (row.getCell(1).value === 'cellMap') cellMapText = String(row.getCell(2).value);
  });
  const map = JSON.parse(cellMapText) as ExcelCellMap;
  for (const edit of edits) {
    const cell = map.inputs.find((input) => edit.target(input.target));
    if (!cell) throw new Error('test: no cell for an edit');
    workbook.getWorksheet(cell.sheet)!.getCell(cell.cell).value = edit.text;
  }
  return new Uint8Array((await workbook.xlsx.writeBuffer()) as ArrayBuffer);
}

async function checkOf(template: RecorderTemplate, record: CalibrationRecord, bytes: Uint8Array) {
  const read = await readExcelRecorderWorkbook(bytes);
  if (!read.ok) throw new Error(`read failed: ${JSON.stringify(read.problems)}`);
  const job = documentToJob(store.get('jobs/jobDoc1')!.data);
  return checkExcelRecorderImport({ file: read.file, record, template, job, ...LISTS });
}

function documentToJob(data: Record<string, any>): Job {
  return { id: 'jobDoc1', ...data } as unknown as Job;
}

/** Real Firestore refuses `undefined` anywhere in written data (the fake's transaction.update does not check). */
function undefinedPaths(value: unknown, trail = ''): string[] {
  if (value === undefined) return [trail || '(root)'];
  if (Array.isArray(value)) return value.flatMap((item, i) => undefinedPaths(item, `${trail}[${i}]`));
  if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => undefinedPaths(v, trail ? `${trail}.${k}` : k));
  }
  return [];
}

/**
 * A = the stored Draft after updateDraftRecord(id, update);
 * B = the stored Draft after a transaction.update(recordRef, draftWriteOf(update)) on a copy of the same stored Draft.
 */
async function storedAfterBoth(update: DraftUpdate): Promise<{ before: DraftDoc; A: DraftDoc; B: DraftDoc }> {
  const before = { ...store.get(`records/${RECORD_ID}`)!.data };
  await calibrationRecordService.updateDraftRecord(RECORD_ID, update);
  const A = store.get(`records/${RECORD_ID}`)!.data;
  store.set(`records/${RECORD_ID}-copy`, { data: { ...before }, version: 0 });
  await fb.runTransaction(fb.db, async (transaction: any) => {
    transaction.update(fb.doc(fb.db, 'records', `${RECORD_ID}-copy`), draftWriteOf(update));
  });
  const B = store.get(`records/${RECORD_ID}-copy`)!.data;
  return { before, A, B };
}

// ── GATE ─────────────────────────────────────────────────────────────────────

describe('Phase 95D1 GATE — the import writes the Draft exactly as updateDraftRecord does', () => {
  it('template WITHOUT directions: cleared record standard and temperature instrument, reportUnit undefined', async () => {
    seedJob();
    const { record, buffer } = await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const bytes = await typeIntoFile(buffer, [
      { target: is('performedBy'), text: 'Somchai' },
      { target: is('envInstrument'), text: null },
      { target: is('recordStandard', { id: 'SW' }), text: null },
      { target: is('recordInput', { id: 'NOTE' }), text: 'typed on site' },
      { target: is('remark'), text: '  a remark  ' },
    ]);
    const check = await checkOf(PLAIN_TEMPLATE, record, bytes);
    expect(check.refusals).toEqual([]);
    const update = check.draftUpdate!;
    // The cases the gate must cover.
    expect(update.environmentInstrumentId).toBe('');
    expect(update.recordStandardIds).toEqual({ SW: '' });
    expect(update.reportUnit).toBeUndefined();
    expect(update.directions).toBeUndefined();

    const write = draftWriteOf(update);
    expect(undefinedPaths(write)).toEqual([]);
    expect(Object.keys(write).sort()).toEqual(
      ['columnUnits', 'environment', 'environmentInstrumentId', 'recordInputs', 'recordStandardIds', 'rows'],
    );

    const { before, A, B } = await storedAfterBoth(update);
    expect(A).not.toStrictEqual(before);
    expect(A).toStrictEqual(B);
    expect(documentToRecord(A, RECORD_ID)).toStrictEqual(documentToRecord(B, RECORD_ID));
    expect(A.recordInputs.NOTE).toBe('typed on site');
    expect('reportUnit' in A).toBe(false);
    expect(documentToRecord(A, RECORD_ID).environmentInstrumentId).toBeUndefined();
  });

  it('template WITH two directions: a cleared direction box, cleared temperature instrument, reportUnit undefined', async () => {
    seedJob();
    const { record, buffer } = await seedExportedDraft(DIRECTION_TEMPLATE, DIRECTION_DOC);
    const bytes = await typeIntoFile(buffer, [
      { target: is('performedBy'), text: 'Somchai' },
      { target: is('envInstrument'), text: null },
      { target: is('dirUucResolution', { dir: 'TEN' }), text: null },
      { target: is('dirRemark', { dir: 'TEN' }), text: null },
      { target: is('dirInput', { dir: 'TEN', id: 'Z2' }), text: '0.5' },
    ]);
    const check = await checkOf(DIRECTION_TEMPLATE, record, bytes);
    expect(check.refusals).toEqual([]);
    const update = check.draftUpdate!;
    expect(update.reportUnit).toBeUndefined();
    expect(update.environmentInstrumentId).toBe('');
    expect('uucResolution' in update.directions!.TEN).toBe(false);
    expect('remark' in update.directions!.TEN).toBe(false);

    const write = draftWriteOf(update);
    expect(undefinedPaths(write)).toEqual([]);
    expect('reportUnit' in write).toBe(false);

    const { before, A, B } = await storedAfterBoth(update);
    expect(A).not.toStrictEqual(before);
    expect(A).toStrictEqual(B);
    expect(documentToRecord(A, RECORD_ID)).toStrictEqual(documentToRecord(B, RECORD_ID));
    expect(A.directions.TEN.uucResolution).toBeUndefined();
    expect('uucResolution' in A.directions.TEN).toBe(false);
    expect(A.directions.TEN.inputs).toEqual({ Z1: '0.002', Z2: '0.5' });
    expect(A.directions.COM).toEqual({ rows: [{ S_A: 2, S_STD: 'EQ2::E9', S_SEL: null, S_T: 'c' }], reportUnit: 'kN', inputs: { Z1: '0' } });
  });
});

// ── Save ─────────────────────────────────────────────────────────────────────

const USER = { uid: 'uid-tech', name: 'Tech Two' };

type SaveInput = Parameters<typeof saveExcelImport>[0];

function saveInput(bytes: Uint8Array, extra: Partial<SaveInput> = {}): SaveInput {
  return { recordId: RECORD_ID, fileName: 'Force record.xlsx', bytes, confirmedDifferences: [], user: USER, template: PLAIN_TEMPLATE, ...LISTS, ...extra };
}

const sha256Of = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex').toUpperCase();
const recordData = () => store.get(`records/${RECORD_ID}`)!.data;
const jobData = () => store.get('jobs/jobDoc1')!.data;
const jobLogs = () => [...store.entries()].filter(([path]) => path.startsWith('jobLogs/')).map(([, entry]) => entry.data);
const uploads = () => vi.mocked(fb.uploadBytesResumable).mock.calls.length;
const codesOf = (result: Awaited<ReturnType<typeof saveExcelImport>>) => (result.ok ? [] : result.problems.map((p) => p.code));
/** The set-up (recordExcelExport, updateDraftRecord) runs transactions too: count only from here. */
const countTransactionsFromHere = () => vi.mocked(fb.runTransaction).mockClear();

/** The stored Draft updateDraftRecord gives from the same draftUpdate, on a copy of the stored Draft (the gate's A). */
async function updateDraftRecordResultOf(update: DraftUpdate): Promise<DraftDoc> {
  store.set('records/REC-EXPECTED', { data: { ...recordData() }, version: 0 });
  await calibrationRecordService.updateDraftRecord('REC-EXPECTED', update);
  const expected = store.get('records/REC-EXPECTED')!.data;
  store.delete('records/REC-EXPECTED');
  return expected;
}

/** A shallow copy: the fakes replace top-level values, never change nested ones. */
const snapshot = (data: DraftDoc) => ({ ...data });

describe('Phase 95D1 — saveExcelImport', () => {
  it('saves: the Draft is exactly what updateDraftRecord writes, one excelImports entry, the original stored with its SHA-256', async () => {
    seedJob();
    const { record, buffer } = await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const bytes = await typeIntoFile(buffer, [
      { target: is('performedBy'), text: '  Somchai  ' },
      { target: is('envInstrument'), text: null },
      { target: is('recordInput', { id: 'NOTE' }), text: 'typed on site' },
      { target: is('remark'), text: '  line one\nline two  ' },
    ]);
    const check = await checkOf(PLAIN_TEMPLATE, record, bytes);
    expect(check.refusals).toEqual([]);
    const expectedDraft = await updateDraftRecordResultOf(check.draftUpdate!);
    const jobBefore = snapshot(jobData());

    countTransactionsFromHere();
    const result = await saveExcelImport(saveInput(bytes));
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const sha = sha256Of(bytes);
    const path = `records/${RECORD_ID}/excelImports/${sha}`;
    const { excelImports, ...draftAfter } = recordData();
    expect(draftAfter).toStrictEqual(expectedDraft);
    expect(excelImports).toHaveLength(1);
    expect(excelImports[0]).toStrictEqual(result.info);
    expect(result.info).toEqual({
      exportId: 'exp-123',
      importedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/),
      importedBy: 'uid-tech',
      importedByName: 'Tech Two',
      fileName: 'Force record.xlsx',
      storagePath: path,
      sha256: sha,
      bytes: bytes.length,
      templateVersion: 4,
      performedBy: 'Somchai',
      recordRemark: 'line one\nline two',
      jobItemChanges: [],
    });
    const object = fakeStorage.readObject(path)!;
    expect(object).toBeDefined();
    expect(Array.from(object.bytes)).toEqual(Array.from(bytes));
    expect(object.customMetadata).toEqual({ sha256: sha });
    expect(object.contentType).toBe(XLSX_CONTENT_TYPE);
    expect(fakeStorage.paths()).toEqual([path]);
    // No Job write, no log, one transaction, no delete (D4).
    expect(jobData()).toStrictEqual(jobBefore);
    expect(store.get('jobs/jobDoc1')!.version).toBe(0);
    expect(jobLogs()).toEqual([]);
    expect(vi.mocked(fb.runTransaction)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fb.deleteObject)).not.toHaveBeenCalled();
    // The mapped record carries it, and the next check knows it (X12).
    const mapped = (await calibrationRecordService.getRecordById(RECORD_ID))!;
    expect(lastImportedExportId(mapped)).toBe('exp-123');
  });

  it('a second save of the same file: stage check, ALREADY_IMPORTED; nothing written; excelImports stays at one', async () => {
    seedJob();
    const { buffer } = await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const bytes = await typeIntoFile(buffer, [{ target: is('performedBy'), text: 'Somchai' }]);
    expect((await saveExcelImport(saveInput(bytes))).ok).toBe(true);
    const recordBefore = snapshot(recordData());
    const versionBefore = store.get(`records/${RECORD_ID}`)!.version;

    const again = await saveExcelImport(saveInput(bytes));
    expect(again.ok).toBe(false);
    if (again.ok) return;
    expect(again.stage).toBe('check');
    expect(codesOf(again)).toContain('ALREADY_IMPORTED');
    expect(recordData()).toStrictEqual(recordBefore);
    expect(store.get(`records/${RECORD_ID}`)!.version).toBe(versionBefore);
    expect(recordData().excelImports).toHaveLength(1);
    expect(uploads()).toBe(1);
  });

  it('D5: a later export imported too adds a second entry, oldest first', async () => {
    seedJob();
    const first = await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const bytes1 = await typeIntoFile(first.buffer, [
      { target: is('performedBy'), text: 'Somchai' },
      { target: is('recordInput', { id: 'NOTE' }), text: 'first' },
    ]);
    expect((await saveExcelImport(saveInput(bytes1, { fileName: 'one.xlsx' }))).ok).toBe(true);
    const second = await exportCurrentDraft(PLAIN_TEMPLATE, 'exp-456');
    const bytes2 = await typeIntoFile(second.buffer, [
      { target: is('performedBy'), text: 'Malee' },
      { target: is('recordInput', { id: 'NOTE' }), text: 'second' },
    ]);
    const result = await saveExcelImport(saveInput(bytes2, { fileName: 'two.xlsx' }));
    expect(result.ok).toBe(true);
    const imports = recordData().excelImports;
    expect(imports.map((entry: any) => [entry.exportId, entry.fileName, entry.performedBy])).toEqual([
      ['exp-123', 'one.xlsx', 'Somchai'],
      ['exp-456', 'two.xlsx', 'Malee'],
    ]);
    expect(recordData().recordInputs.NOTE).toBe('second');
    expect(fakeStorage.paths()).toHaveLength(2);
  });

  it('D2: a calibration date difference not confirmed cancels the import (nothing written); confirmed, it changes only that Job item value and logs it', async () => {
    seedJob();
    const { buffer } = await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const bytes = await typeIntoFile(buffer, [
      { target: is('performedBy'), text: 'Somchai' },
      { target: is('calibrationDate'), text: '2026-12-10' },
    ]);
    const prepared = await prepareExcelImport({ recordId: RECORD_ID, bytes, template: PLAIN_TEMPLATE, ...LISTS });
    expect(prepared.ok).toBe(true);
    if (!prepared.ok) return;
    expect(prepared.check.refusals).toEqual([]);
    expect(prepared.check.differences).toEqual([
      { field: 'calibrationDate', label: 'Calibration date', sheet: expect.any(String), cell: expect.any(String), fileValue: '2026-12-10', jobItemValue: '2026-12-08' },
    ]);
    const recordBefore = snapshot(recordData());
    const jobBefore = snapshot(jobData());

    const refused = await saveExcelImport(saveInput(bytes, { confirmedDifferences: [] }));
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.stage).toBe('confirm');
    expect(codesOf(refused)).toEqual(['DIFFERENCES_NOT_CONFIRMED']);
    expect(fakeStorage.paths()).toEqual([]);
    expect(uploads()).toBe(0);
    expect(recordData()).toStrictEqual(recordBefore);
    expect(jobData()).toStrictEqual(jobBefore);
    expect(jobLogs()).toEqual([]);

    countTransactionsFromHere();
    const saved = await saveExcelImport(saveInput(bytes, { confirmedDifferences: prepared.check.differences }));
    expect(saved.ok).toBe(true);
    if (!saved.ok) return;
    const after = jobData();
    expect(after.equipment[1].calibrationDate).toBe('2026-12-10');
    expect(after.equipment[0]).toStrictEqual(jobBefore.equipment[0]);
    expect({ ...after.equipment[1], calibrationDate: '2026-12-08' }).toStrictEqual(jobBefore.equipment[1]);
    const { equipment: _equipmentAfter, updatedAt: updatedAfter, ...restAfter } = after;
    const { equipment: _equipmentBefore, updatedAt: updatedBefore, ...restBefore } = jobBefore;
    expect(restAfter).toStrictEqual(restBefore);
    expect(updatedAfter).not.toBe(updatedBefore);
    expect(typeof updatedAfter.toDate).toBe('function');
    const changes = [{ field: 'calibrationDate', label: 'Calibration date', from: '2026-12-08', to: '2026-12-10' }];
    expect(saved.info.jobItemChanges).toEqual(changes);
    expect(recordData().excelImports[0].jobItemChanges).toEqual(changes);
    const logs = jobLogs();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toEqual({
      jobId: 'jobDoc1',
      action: 'excelImport.jobItemUpdated',
      details: { recordId: RECORD_ID, itemId: 'item1', exportId: 'exp-123', sha256: sha256Of(bytes), changes },
      userId: 'uid-tech',
      userName: 'Tech Two',
      userEmail: '',
      timestamp: expect.objectContaining({ toDate: expect.any(Function) }),
    });
    expect(vi.mocked(fb.runTransaction)).toHaveBeenCalledTimes(1);
  });

  it('D2: confirming only some of the differences cancels the import; all of them, in any order, saves', async () => {
    seedJob();
    const { buffer } = await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const bytes = await typeIntoFile(buffer, [
      { target: is('performedBy'), text: 'Somchai' },
      { target: is('calibrationDate'), text: '2026-12-10' },
      { target: is('uucResolution'), text: '0.05' },
    ]);
    const prepared = await prepareExcelImport({ recordId: RECORD_ID, bytes, template: PLAIN_TEMPLATE, ...LISTS });
    if (!prepared.ok) throw new Error('prepare failed');
    expect(prepared.check.differences.map((d) => d.field)).toEqual(['calibrationDate', 'uucResolution']);
    const recordBefore = snapshot(recordData());
    const partial = await saveExcelImport(saveInput(bytes, { confirmedDifferences: [prepared.check.differences[0]] }));
    expect(partial.ok).toBe(false);
    if (partial.ok) return;
    expect(partial.stage).toBe('confirm');
    expect(recordData()).toStrictEqual(recordBefore);
    expect(fakeStorage.paths()).toEqual([]);
    const both = await saveExcelImport(saveInput(bytes, { confirmedDifferences: [...prepared.check.differences].reverse() }));
    expect(both.ok).toBe(true);
    expect(jobData().equipment[1]).toMatchObject({ calibrationDate: '2026-12-10', resolution: '0.05', unit: 'kN' });
    expect(jobLogs()).toHaveLength(1);
  });

  it('D3: a blank UUC resolution / unit in the file is not a difference; the Job item keeps its values; no log', async () => {
    seedJob();
    const { record, buffer } = await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const bytes = await typeIntoFile(buffer, [
      { target: is('performedBy'), text: 'Somchai' },
      { target: is('uucResolution'), text: null },
      { target: is('uucUnit'), text: null },
    ]);
    // The 95C check lists both (a blank too); prepare drops them (D3).
    const raw = await checkOf(PLAIN_TEMPLATE, record, bytes);
    expect(raw.differences.map((d) => [d.field, d.fileValue, d.jobItemValue])).toEqual([
      ['uucResolution', '', '0.1'],
      ['uucUnit', '', 'kN'],
    ]);
    const prepared = await prepareExcelImport({ recordId: RECORD_ID, bytes, template: PLAIN_TEMPLATE, ...LISTS });
    if (!prepared.ok) throw new Error('prepare failed');
    expect(prepared.check.differences).toEqual([]);
    const jobBefore = snapshot(jobData());

    const result = await saveExcelImport(saveInput(bytes, { confirmedDifferences: [] }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.info.jobItemChanges).toEqual([]);
    expect(jobData()).toStrictEqual(jobBefore);
    expect(jobData().equipment[1]).toMatchObject({ resolution: '0.1', unit: 'kN' });
    expect(store.get('jobs/jobDoc1')!.version).toBe(0);
    expect(jobLogs()).toEqual([]);
  });

  it('the Draft changed between prepare and save: stage check, DRAFT_CHANGED; nothing written or uploaded', async () => {
    seedJob();
    const { buffer } = await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const bytes = await typeIntoFile(buffer, [{ target: is('performedBy'), text: 'Somchai' }]);
    const prepared = await prepareExcelImport({ recordId: RECORD_ID, bytes, template: PLAIN_TEMPLATE, ...LISTS });
    if (!prepared.ok) throw new Error('prepare failed');
    expect(prepared.check.refusals).toEqual([]);
    // Someone edits the Draft in LIMS.
    const entry = store.get(`records/${RECORD_ID}`)!;
    store.set(`records/${RECORD_ID}`, { data: { ...entry.data, rows: [{ ...entry.data.rows[0], S_A: 11 }, ...entry.data.rows.slice(1)] }, version: entry.version + 1 });
    const recordBefore = snapshot(recordData());
    const jobBefore = snapshot(jobData());

    countTransactionsFromHere();
    const result = await saveExcelImport(saveInput(bytes));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.stage).toBe('check');
    expect(codesOf(result)).toContain('DRAFT_CHANGED');
    expect(recordData()).toStrictEqual(recordBefore);
    expect(jobData()).toStrictEqual(jobBefore);
    expect(fakeStorage.paths()).toEqual([]);
    expect(vi.mocked(fb.runTransaction)).not.toHaveBeenCalled();
  });

  it('the Job item changed after the upload, before the transaction: stage save; record and Job untouched; the file stays and a retry reuses it', async () => {
    seedJob();
    const { buffer } = await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const bytes = await typeIntoFile(buffer, [{ target: is('performedBy'), text: 'Somchai' }]);
    const recordBefore = snapshot(recordData());
    const path = excelImportPathOf(RECORD_ID, sha256Of(bytes));
    fakeStorage.afterNextUpload(() => {
      const entry = store.get('jobs/jobDoc1')!;
      const equipment = entry.data.equipment.map((item: any) => (item.id === 'item1' ? { ...item, serialNumber: 'SN-CHANGED' } : item));
      store.set('jobs/jobDoc1', { data: { ...entry.data, equipment }, version: entry.version + 1 });
    });

    const result = await saveExcelImport(saveInput(bytes));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.stage).toBe('save');
    expect(codesOf(result).some((code) => code === 'JOB_ITEM_CHANGED' || code === 'JOB_ITEM_CHANGED_SINCE_CHECK')).toBe(true);
    expect(recordData()).toStrictEqual(recordBefore);
    expect(jobData().equipment[1].serialNumber).toBe('SN-CHANGED');
    expect(jobLogs()).toEqual([]);
    expect(fakeStorage.readObject(path)).toBeDefined();
    expect(vi.mocked(fb.deleteObject)).not.toHaveBeenCalled();
    expect(uploads()).toBe(1);

    seedJob(); // the Job as it was
    const retry = await saveExcelImport(saveInput(bytes));
    expect(retry.ok).toBe(true);
    expect(uploads()).toBe(1); // no new upload: the stored file is reused
    expect(vi.mocked(getMetadata)).toHaveBeenCalledTimes(2);
    expect(recordData().excelImports).toHaveLength(1);
    expect(recordData().excelImports[0].storagePath).toBe(path);
  });

  it('a failed transaction: stage save, SAVE_FAILED, saying the stored file stays in Storage, unreferenced, and is reused', async () => {
    seedJob();
    const { buffer } = await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const bytes = await typeIntoFile(buffer, [{ target: is('performedBy'), text: 'Somchai' }]);
    const recordBefore = snapshot(recordData());
    vi.mocked(fb.runTransaction).mockRejectedValueOnce(new Error('network down'));
    const result = await saveExcelImport(saveInput(bytes));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.stage).toBe('save');
    expect(codesOf(result)).toEqual(['SAVE_FAILED']);
    const path = excelImportPathOf(RECORD_ID, sha256Of(bytes));
    expect(result.problems[0].message).toContain('network down');
    expect(result.problems[0].message).toContain(path);
    expect(result.problems[0].message).toContain('referenced by no record');
    expect(result.problems[0].message).toContain('reuses it');
    expect(recordData()).toStrictEqual(recordBefore);
    expect(fakeStorage.readObject(path)).toBeDefined();
    expect(vi.mocked(fb.deleteObject)).not.toHaveBeenCalled();
  });

  it('an object already at the path with a different SHA-256 (or size): stage storage, STORED_FILE_MISMATCH; nothing written', async () => {
    seedJob();
    const { buffer } = await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const bytes = await typeIntoFile(buffer, [{ target: is('performedBy'), text: 'Somchai' }]);
    const sha = sha256Of(bytes);
    const path = excelImportPathOf(RECORD_ID, sha);
    const recordBefore = snapshot(recordData());

    fakeStorage.putObject(path, bytes, XLSX_CONTENT_TYPE, { sha256: 'A'.repeat(64) });
    countTransactionsFromHere();
    const bySha = await saveExcelImport(saveInput(bytes));
    expect(bySha.ok).toBe(false);
    if (bySha.ok) return;
    expect(bySha.stage).toBe('storage');
    expect(codesOf(bySha)).toEqual(['STORED_FILE_MISMATCH']);

    fakeStorage.putObject(path, bytes.slice(0, 10), XLSX_CONTENT_TYPE, { sha256: sha });
    const bySize = await saveExcelImport(saveInput(bytes));
    expect(codesOf(bySize)).toEqual(['STORED_FILE_MISMATCH']);

    expect(uploads()).toBe(0);
    expect(recordData()).toStrictEqual(recordBefore);
    expect(vi.mocked(fb.runTransaction)).not.toHaveBeenCalled();
    expect(Array.from(fakeStorage.readObject(path)!.bytes)).toEqual(Array.from(bytes.slice(0, 10)));
  });

  it('an upload that fails, or stores another size: stage storage (STORAGE_FAILED / STORED_SIZE_MISMATCH); nothing else written', async () => {
    seedJob();
    const { buffer } = await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const bytes = await typeIntoFile(buffer, [{ target: is('performedBy'), text: 'Somchai' }]);
    const recordBefore = snapshot(recordData());

    fakeStorage.failNextUpload('quota exceeded');
    countTransactionsFromHere();
    const failed = await saveExcelImport(saveInput(bytes));
    expect(failed.ok).toBe(false);
    if (failed.ok) return;
    expect(failed.stage).toBe('storage');
    expect(codesOf(failed)).toEqual(['STORAGE_FAILED']);
    expect(failed.problems[0].message).toContain('quota exceeded');

    fakeStorage.nextUploadReportsSize(5);
    const short = await saveExcelImport(saveInput(bytes));
    expect(short.ok).toBe(false);
    if (short.ok) return;
    expect(short.stage).toBe('storage');
    expect(codesOf(short)).toEqual(['STORED_SIZE_MISMATCH']);
    expect(short.problems[0].message).toContain('cannot be removed');

    expect(recordData()).toStrictEqual(recordBefore);
    expect(vi.mocked(fb.runTransaction)).not.toHaveBeenCalled();
    expect(vi.mocked(fb.deleteObject)).not.toHaveBeenCalled();
  });

  it('a record that is not a Draft: stage check, RECORD_NOT_DRAFT; nothing uploaded', async () => {
    seedJob();
    const { buffer } = await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const bytes = await typeIntoFile(buffer, [{ target: is('performedBy'), text: 'Somchai' }]);
    const entry = store.get(`records/${RECORD_ID}`)!;
    store.set(`records/${RECORD_ID}`, { data: { ...entry.data, status: 'committed' }, version: entry.version + 1 });
    const recordBefore = snapshot(recordData());
    const result = await saveExcelImport(saveInput(bytes));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.stage).toBe('check');
    expect(codesOf(result)).toContain('RECORD_NOT_DRAFT');
    expect(uploads()).toBe(0);
    expect(fakeStorage.paths()).toEqual([]);
    expect(recordData()).toStrictEqual(recordBefore);
  });

  it('a record that is not found: stage check, RECORD_NOT_FOUND', async () => {
    seedJob();
    const { buffer } = await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const bytes = await typeIntoFile(buffer, [{ target: is('performedBy'), text: 'Somchai' }]);
    const result = await saveExcelImport(saveInput(bytes, { recordId: 'REC-NONE' }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.stage).toBe('check');
    expect(codesOf(result)).toEqual(['RECORD_NOT_FOUND']);
    expect(uploads()).toBe(0);
  });

  it('a file that is not a workbook: stage read', async () => {
    seedJob();
    await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const result = await saveExcelImport(saveInput(new Uint8Array([1, 2, 3, 4])));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.stage).toBe('read');
    expect(codesOf(result)).toEqual(['NOT_XLSX']);
    expect(uploads()).toBe(0);
  });

  it('input: 0 bytes, over 10 MiB, a blank file name, a blank uid, no record id: stage input; nothing read or written', async () => {
    seedJob();
    const { buffer } = await seedExportedDraft(PLAIN_TEMPLATE, PLAIN_DOC);
    const bytes = await typeIntoFile(buffer, [{ target: is('performedBy'), text: 'Somchai' }]);
    const cases: Array<[Partial<SaveInput>, string]> = [
      [{ bytes: new Uint8Array(0) }, 'FILE_EMPTY'],
      [{ bytes: new Uint8Array(EXCEL_IMPORT_MAX_BYTES + 1) }, 'FILE_TOO_LARGE'],
      [{ fileName: '   ' }, 'FILE_NAME_BLANK'],
      [{ user: { uid: '', name: 'X' } }, 'USER_MISSING'],
      [{ recordId: '' }, 'RECORD_ID_MISSING'],
    ];
    for (const [extra, code] of cases) {
      const result = await saveExcelImport(saveInput(bytes, extra));
      expect(result.ok).toBe(false);
      if (result.ok) continue;
      expect(result.stage).toBe('input');
      expect(codesOf(result)).toEqual([code]);
    }
    expect(EXCEL_IMPORT_MAX_BYTES).toBe(10 * 1024 * 1024);
    expect(vi.mocked(getMetadata)).not.toHaveBeenCalled();
    expect(uploads()).toBe(0);
    expect(recordData().excelImports).toBeUndefined();
  });
});

// ── Pure helpers and the record mapper ───────────────────────────────────────

describe('Phase 95D1 — helpers', () => {
  const diff = (field: JobItemDifference['field'], fileValue: string, jobItemValue = 'x'): JobItemDifference => ({
    field, label: field, sheet: 'Record', cell: 'B2', fileValue, jobItemValue,
  });

  it('importableDifferences drops only a blank UUC resolution / unit (D3), keeps order and the calibration date', () => {
    const list = [diff('uucUnit', 'kN'), diff('uucResolution', ''), diff('calibrationDate', ''), diff('uucUnit', ''), diff('uucResolution', '0.5')];
    expect(importableDifferences(list)).toEqual([list[0], list[2], list[4]]);
    expect(importableDifferences([])).toEqual([]);
  });

  it('lastImportedExportId: undefined with none, else the last entry', () => {
    expect(lastImportedExportId({})).toBeUndefined();
    expect(lastImportedExportId({ excelImports: [] })).toBeUndefined();
    const entry = (exportId: string) => ({ exportId }) as any;
    expect(lastImportedExportId({ excelImports: [entry('a'), entry('b')] })).toBe('b');
  });

  it('excelImportPathOf and the content type', () => {
    expect(excelImportPathOf('R1', 'AB'.repeat(32))).toBe(`records/R1/excelImports/${'AB'.repeat(32)}`);
    expect(XLSX_CONTENT_TYPE).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  });

  it('documentToRecord copies excelImports (no shared arrays); absent stays absent', () => {
    const without = documentToRecord({ ...PLAIN_DOC }, 'R');
    expect('excelImports' in without).toBe(false);
    const stored = [
      { exportId: 'a', jobItemChanges: [] },
      { exportId: 'b', jobItemChanges: [{ field: 'uucUnit', label: 'UUC unit', from: 'N', to: 'kN' }] },
    ];
    const mapped = documentToRecord({ ...PLAIN_DOC, excelImports: stored }, 'R');
    expect(mapped.excelImports).toEqual(stored);
    expect(mapped.excelImports).not.toBe(stored);
    expect(mapped.excelImports![1]).not.toBe(stored[1]);
    expect(mapped.excelImports![1].jobItemChanges).not.toBe(stored[1].jobItemChanges);
    expect(mapped.excelImports![1].jobItemChanges[0]).not.toBe(stored[1].jobItemChanges[0]);
  });
});
