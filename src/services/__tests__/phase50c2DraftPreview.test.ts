/**
 * phase50c2DraftPreview.test.ts
 *
 * Phase 50C2: calibrationRecordService.buildDraftPreview(draft) evaluates a
 * draft the way commitRecord would evaluate it now, for the DRAFT-watermarked
 * certificate preview, and writes nothing (owner decisions P1-P6).
 *   1. without directions, a complete draft's preview equals what commit stores
 *   2. with two ticked directions, each direction equals the committed one
 *   3. a direction that is not ticked is absent, as at commit
 *   4. nothing is written: every stored document, its version and the counter
 *      are unchanged, and the draft passed in is not mutated
 *   5. an incomplete draft still previews; its issues are commit's, in order,
 *      and only the cells with an error are left out
 *   6. a Job edited after the draft was created reaches the preview
 *   7. the result is still a draft: no record number, no committedAt
 * Also: a standard that cannot be loaded is listed as commit lists it (owner
 * ruling 2026-10-12: commit's fail-closed checks are shared with the preview),
 * a Job or item that cannot be read throws as commit does, and only a draft
 * is previewed.
 *
 * Uses the same fake Firestore as phase50cFreezeJobItem.test.ts. The
 * directions template is phase49fDirections.test.ts's, with two directions
 * and one direction input box.
 *
 * Every frozen snapshot carries `capturedAt`, the moment it was read, so the
 * preview's and commit's differ there by the time between the two calls.
 * They are compared with that one field left out (after checking it is a Date).
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type {
  CalibrationRecord,
  RecordDirectionData,
  RecordInputField,
  RecorderTemplate,
  TemplateDirection,
} from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { calibrationRecordService, RecordNotCommittableError } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { unitConversionRuleService } from '../unitConversionRuleService';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

// ── Fixtures ────────────────────────────────────────────────────────────────

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const TMP_ID = 'CAL-TMP-001';

/** F = 10·R newtons. */
const STD_A = 'CAL-A::eq-a';
/** A key nothing can load. */
const STD_MISSING = 'NOPE::eq-0';

type ItemFields = {
  resolution?: string;
  unit?: string;
  certificateNumber?: string;
  calibrationDate?: string;
  calibrationMethods?: string;
};

function seedJob(item: ItemFields) {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Preview Job',
      customerName: 'Acme Labs',
      customerAddress: '123 Main St',
      customerContact: 'Jane Doe',
      customerEmail: 'jane@acme.test',
      customerPhone: '555-1234',
      assignedStaff: 'Tech One',
      receivedDate: '2026-01-01',
      equipment: [
        {
          id: ITEM_ID,
          name: 'Universal Testing Machine',
          manufacturer: 'Acme',
          model: 'X100',
          serialNumber: 'SN-1',
          assetTag: 'AT-1',
          accessories: 'None',
          machineLocation: 'Lab A',
          equipmentTypeId: EQTYPE_ID,
          ...item,
        },
      ],
    },
    version: 0,
  });
  // Phase 49H: the temperature instrument every draft names (H2).
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
}

/** Replaces fields of the job item in place, as an edit on the Job would. */
function editJobItem(item: ItemFields) {
  const entry = store().get(`jobs/${JOB_ID}`)!;
  const equipment = entry.data.equipment.map((eq: any) => (eq.id === ITEM_ID ? { ...eq, ...item } : eq));
  store().set(`jobs/${JOB_ID}`, { data: { ...entry.data, equipment }, version: entry.version + 1 });
}

function seedStandard(key: string, slope: number) {
  const [equipmentId, equationId] = key.split('::');
  store().set(`equipmentControl/${equipmentId}`, {
    data: {
      name: `Transducer ${equipmentId}`,
      category: 'FRC',
      serialNumber: `SN-${equipmentId}`,
      isReferenceStandard: true,
      status: 'active',
      lastCalibrationDate: '2026-01-15',
      nextCalibrationDate: '2027-01-15',
    },
    version: 0,
  });
  store().set(`equipmentControl/${equipmentId}/conversionEquations/${equationId}`, {
    data: {
      name: 'range',
      inputUnit: 'mV/V',
      outputUnit: 'N',
      degree: 1,
      // Stored DESCENDING: [slope, 0] is F = slope·R.
      coefficients: [slope, 0].map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
      divisor: 1,
      uCal: 0.05,
      createdAt: new Date('2026-01-15'),
    },
    version: 0,
  });
}

async function seedRule(): Promise<string> {
  return unitConversionRuleService.add({
    name: 'mV/V to %', fromUnit: 'mV/V', toUnit: '%', expression: 'VALUE * 100', active: true, createdBy: 'admin1',
  });
}

async function seedActiveTemplate(template: RecorderTemplate): Promise<string> {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = template;
  const id = await recorderTemplateService.createTemplate(input as any);
  await recorderTemplateService.publishTemplate(id, 'admin1');
  return id;
}

/** No directions. One required temperature round (roundCount 1, no round settings). */
function plainTemplate(): RecorderTemplate {
  return {
    id: 'tplPlain',
    name: 'Preview test',
    equipmentTypeId: EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 3,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['PRV'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [
      {
        id: 'M',
        label: 'Measurement',
        order: 0,
        columns: [
          { id: 'STDSEL', label: 'Standard', order: 0, type: 'standard' },
          { id: 'NOM', label: 'Nominal', order: 1, type: 'number' },
          { id: 'R', label: 'Reading', order: 2, type: 'number' },
          { id: 'F', label: 'Force', order: 3, type: 'formula', expression: 'STD_C1 * M_R * STD_TO_N' },
          {
            id: 'ERR', label: 'Error', order: 4, type: 'formula', expression: 'M_F - M_NOM',
            unitMode: 'fixed', unit: '%', conversionEnabled: true, conversionSourceUnit: 'mV/V',
          },
          { id: 'RES', label: 'Resolution', order: 5, type: 'formula', expression: 'UUC_RES * UUC_TO_N' },
        ],
      },
    ],
    summaryFields: [
      { id: 'NPTS', label: 'Points', type: 'number', expression: 'col_count(M_NOM)' },
      { id: 'FMAX', label: 'Max force', type: 'number', expression: 'col_max(M_F)' },
    ],
    customFunctions: [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
  };
}

const RECORD_INPUTS: RecordInputField[] = [
  { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
  { id: 'COMP', label: 'Compression performed', type: 'checkbox' },
];

const DIRECTIONS: TemplateDirection[] = [
  { id: 'T', label: 'Tension', enabledBy: 'TENS' },
  { id: 'C', label: 'Compression', enabledBy: 'COMP' },
];

/** phase49fDirections.test.ts's template with two directions and one direction input box. */
function directionsTemplate(): RecorderTemplate {
  return {
    ...plainTemplate(),
    id: 'tplDir',
    name: 'Directions preview test',
    recordNumberFormat: {
      parts: ['FRC'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [
      {
        id: 'M',
        label: 'Measurement',
        order: 0,
        columns: [
          { id: 'STDSEL', label: 'Standard', order: 0, type: 'standard' },
          { id: 'NOM', label: 'Nominal', order: 1, type: 'number' },
          { id: 'R', label: 'Reading', order: 2, type: 'number' },
          { id: 'F', label: 'Force', order: 3, type: 'formula', expression: 'STD_C1 * M_R * STD_TO_N / REPORT_TO_N' },
          {
            id: 'ERR', label: 'Error', order: 4, type: 'formula', expression: 'M_F - M_NOM',
            unitMode: 'fixed', unit: '%', conversionEnabled: true, conversionSourceUnit: 'mV/V',
          },
          { id: 'RES', label: 'Resolution', order: 5, type: 'formula', expression: 'UUC_RES * UUC_TO_N / REPORT_TO_N' },
          { id: 'D', label: 'Direction code', order: 6, type: 'formula', expression: 'DIR_IS_T * 10 + DIR_IS_C' },
        ],
      },
    ],
    summaryFields: [
      { id: 'NPTS', label: 'Points', type: 'number', expression: 'col_count(M_NOM)' },
      { id: 'FMAX', label: 'Max force', type: 'number', expression: 'col_max(M_F)' },
      { id: 'DIRS', label: 'Direction code', type: 'number', expression: 'DIR_IS_T * 10 + DIR_IS_C' },
    ],
    recordInputs: RECORD_INPUTS,
    directions: DIRECTIONS,
    directionInputs: [{ id: 'Z1', label: 'Zero after run 1' }],
  };
}

const ENVIRONMENT: CalibrationRecord['environment'] = [{ roundIndex: 1, temperatureC: 21.5 }];

const PLAIN_ITEM: ItemFields = {
  resolution: '0.01',
  unit: 'N',
  certificateNumber: 'CERT-TEST-001',
  calibrationDate: '2026-10-01',
  calibrationMethods: 'M1',
};

const PLAIN_ROWS: CalibrationRecord['rows'] = [
  { M_STDSEL: STD_A, M_NOM: 24.9, M_R: 2.5 },
  { M_STDSEL: STD_A, M_NOM: 50.2, M_R: 5 },
  {}, // never used: dropped at commit
];

async function setupPlainDraft(rows: CalibrationRecord['rows'] = PLAIN_ROWS): Promise<{ recordId: string; templateId: string }> {
  seedJob(PLAIN_ITEM);
  seedStandard(STD_A, 10);
  await seedRule();
  const templateId = await seedActiveTemplate(plainTemplate());
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, { rows, environment: ENVIRONMENT, environmentInstrumentId: TMP_ID });
  return { recordId, templateId };
}

const DIRECTIONS_ITEM: ItemFields = {
  resolution: '0.001',
  unit: 'kN',
  certificateNumber: 'CERT-TEST-001',
  calibrationDate: '2026-10-01',
};

/** T reports in kN with the Job's UUC values; C reports in N and overrides both. */
function directionsData(): Record<string, RecordDirectionData> {
  return {
    T: {
      rows: [{ M_STDSEL: STD_A, M_NOM: 0.025, M_R: 2.5 }, { M_STDSEL: STD_A, M_NOM: 0.049, M_R: 5 }, {}],
      reportUnit: 'kN',
      inputs: { Z1: '0.5' },
    },
    C: {
      rows: [
        { M_STDSEL: STD_A, M_NOM: 25, M_R: 2.5 },
        { M_STDSEL: STD_A, M_NOM: 50, M_R: 5 },
        { M_STDSEL: STD_A, M_NOM: 99, M_R: 10 },
      ],
      reportUnit: 'N',
      uucResolution: '0.5',
      uucUnit: 'N',
      inputs: { Z1: '0.25' },
    },
  };
}

async function setupDirectionsDraft(recordInputs: Record<string, boolean | string>): Promise<{ recordId: string }> {
  seedJob(DIRECTIONS_ITEM);
  seedStandard(STD_A, 10);
  await seedRule();
  await seedActiveTemplate(directionsTemplate());
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    directions: directionsData(),
    environment: ENVIRONMENT,
    recordInputs,
    environmentInstrumentId: TMP_ID,
  });
  return { recordId };
}

// ── Helpers ─────────────────────────────────────────────────────────────────

async function readDraft(recordId: string): Promise<CalibrationRecord> {
  const draft = await calibrationRecordService.getRecordById(recordId);
  expect(draft!.status).toBe('draft');
  return draft!;
}

async function commitAndRead(recordId: string): Promise<CalibrationRecord> {
  await calibrationRecordService.commitRecord(recordId, 'tech1');
  const committed = await calibrationRecordService.getRecordById(recordId);
  expect(committed!.status).toBe('committed');
  return committed!;
}

/** A frozen snapshot without its capturedAt, after checking it is a Date. */
function withoutCapturedAt<T extends { capturedAt: Date }>(snapshot: T | undefined): Omit<T, 'capturedAt'> | undefined {
  if (!snapshot) return undefined;
  const { capturedAt, ...rest } = snapshot;
  expect(capturedAt).toBeInstanceOf(Date);
  return rest;
}

function mapWithoutCapturedAt<T extends { capturedAt: Date }>(snapshots: Record<string, T> | undefined) {
  return Object.fromEntries(Object.entries(snapshots ?? {}).map(([key, snapshot]) => [key, withoutCapturedAt(snapshot)]));
}

/** What commit freezes on the record itself, capturedAt left out. */
function frozenValues(record: CalibrationRecord) {
  return {
    rows: record.rows,
    summary: record.summary,
    standardSnapshots: mapWithoutCapturedAt(record.standardSnapshots),
    environmentInstrument: withoutCapturedAt(record.environmentInstrument),
    conversionSnapshots: mapWithoutCapturedAt(record.conversionSnapshots),
    contextSnapshotItem: record.contextSnapshot.item,
  };
}

/**
 * A deep copy of a stored value. Timestamps are kept as they are: a fake
 * Timestamp.now() gives a new Date on every toDate(), so copying its date
 * would make two reads of an untouched document differ.
 */
function copyStored(value: unknown): unknown {
  if (value instanceof Date) return new Date(value.getTime());
  if (Array.isArray(value)) return value.map(copyStored);
  if (value !== null && typeof value === 'object' && typeof (value as { toDate?: unknown }).toDate !== 'function') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copyStored(item)]));
  }
  return value;
}

function storeContents() {
  return new Map(
    [...store().entries()].map(([path, entry]) => [path, { entry, version: entry.version, data: copyStored(entry.data) }]),
  );
}

/** Freezes every nested object, so any write to it throws (test modules are strict mode). */
function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const item of Object.values(value)) deepFreeze(item);
  }
  return value;
}

// ── Tests ───────────────────────────────────────────────────────────────────

describe('buildDraftPreview — a template without directions', () => {
  it('1. a complete draft has no issues, and its preview equals what commit then stores', async () => {
    const { recordId } = await setupPlainDraft();
    const preview = await calibrationRecordService.buildDraftPreview(await readDraft(recordId));
    expect(preview.issues).toEqual([]);

    const committed = await commitAndRead(recordId);
    expect(frozenValues(preview.record)).toEqual(frozenValues(committed));

    // Not equal by being empty: the blank row is dropped, both rows computed,
    // both errors converted, the standard and the instrument frozen.
    expect(preview.record.rows).toHaveLength(2);
    expect(preview.record.rows.map((row) => row.M_F)).toEqual([10 * 2.5 * 1, 10 * 5 * 1]);
    expect(preview.record.summary).toEqual({ NPTS: 2, FMAX: 10 * 5 * 1 });
    expect(Object.keys(preview.record.conversionSnapshots!)).toEqual(['0:M_ERR', '1:M_ERR']);
    expect(Object.keys(preview.record.standardSnapshots!)).toEqual([STD_A]);
    expect(preview.record.environmentInstrument!.equipmentId).toBe(TMP_ID);
  });
});

describe('buildDraftPreview — a template with two directions', () => {
  it('2. both ticked: each direction equals the committed one', async () => {
    const { recordId } = await setupDirectionsDraft({ TENS: true, COMP: true });
    const preview = await calibrationRecordService.buildDraftPreview(await readDraft(recordId));
    expect(preview.issues).toEqual([]);

    const committed = await commitAndRead(recordId);
    expect(Object.keys(preview.record.directions!)).toEqual(['T', 'C']);
    expect(Object.keys(committed.directions!)).toEqual(['T', 'C']);
    for (const id of ['T', 'C']) {
      const shown = preview.record.directions![id];
      const stored = committed.directions![id];
      expect(shown.rows).toEqual(stored.rows);
      expect(shown.summary).toEqual(stored.summary);
      expect(shown.inputs).toEqual(stored.inputs);
      expect(shown.reportUnit).toEqual(stored.reportUnit);
      expect(shown.uucResolution).toEqual(stored.uucResolution);
      expect(shown.uucUnit).toEqual(stored.uucUnit);
      expect(mapWithoutCapturedAt(shown.conversionSnapshots)).toEqual(mapWithoutCapturedAt(stored.conversionSnapshots));
    }
    // The record's own values too: with directions its rows and summary stay empty.
    expect(frozenValues(preview.record)).toEqual(frozenValues(committed));

    // Not equal by being empty.
    expect(preview.record.directions!.T).toMatchObject({ reportUnit: 'kN', uucResolution: '0.001', uucUnit: 'kN', inputs: { Z1: '0.5' } });
    expect(preview.record.directions!.C).toMatchObject({ reportUnit: 'N', uucResolution: '0.5', uucUnit: 'N', inputs: { Z1: '0.25' } });
    expect(preview.record.directions!.T.rows).toHaveLength(2);
    expect(preview.record.directions!.C.rows).toHaveLength(3);
    expect(preview.record.directions!.T.summary).toMatchObject({ NPTS: 2, DIRS: 10 });
    expect(preview.record.directions!.C.summary).toMatchObject({ NPTS: 3, DIRS: 1 });
    expect(Object.keys(preview.record.directions!.C.conversionSnapshots!)).toEqual(['0:M_ERR', '1:M_ERR', '2:M_ERR']);
  });

  it('3. a direction that is not ticked has no entry in the preview, as at commit', async () => {
    const { recordId } = await setupDirectionsDraft({ TENS: true, COMP: false });
    const draft = await readDraft(recordId);
    expect(Object.keys(draft.directions!)).toEqual(['T', 'C']); // the draft keeps Compression's rows (F4)

    const preview = await calibrationRecordService.buildDraftPreview(draft);
    expect(preview.issues).toEqual([]);
    expect(Object.keys(preview.record.directions!)).toEqual(['T']);

    const committed = await commitAndRead(recordId);
    expect(Object.keys(committed.directions!)).toEqual(['T']);
    expect(preview.record.directions!.T.rows).toEqual(committed.directions!.T.rows);
  });
});

describe('buildDraftPreview — writes nothing (P5)', () => {
  it('4. every stored document, its version and the counter are unchanged; the draft passed in is not mutated', async () => {
    const { recordId, templateId } = await setupPlainDraft();
    // A counter that already holds a number, so "unchanged" is not just "still absent".
    store().set(`recordNumberCounters/${templateId}`, { data: { currentNumber: 7, currentYear: 2026 }, version: 3 });
    const draft = await readDraft(recordId);
    const draftCopy = structuredClone(draft);
    deepFreeze(draft); // any write to the draft, or to a stored row it shares, now throws

    const before = storeContents();
    const preview = await calibrationRecordService.buildDraftPreview(draft);
    const after = storeContents();

    expect(preview.issues).toEqual([]);
    expect([...after.keys()]).toEqual([...before.keys()]);
    for (const [path, read] of before) {
      // Every write in the fake replaces the entry, so the same entry means no write.
      expect(after.get(path)!.entry, path).toBe(read.entry);
      expect(after.get(path)!.version, path).toBe(read.version);
      // And nothing that was read was changed in place.
      expect(after.get(path)!.data, path).toEqual(read.data);
    }
    expect(store().get(`recordNumberCounters/${templateId}`)).toEqual({
      data: { currentNumber: 7, currentYear: 2026 },
      version: 3,
    });
    expect(draft).toEqual(draftCopy);
    expect(preview.record).not.toBe(draft);
  });
});

describe('buildDraftPreview — an incomplete draft (P3)', () => {
  it('5. still previews; its issues are the ones commit refuses with, in order; only cells with an error are left out', async () => {
    const { recordId } = await setupPlainDraft([
      { M_STDSEL: STD_A, M_NOM: 25, M_R: 2.5 },
      { M_STDSEL: STD_A, M_NOM: 50, M_R: null }, // no reading, so M_F and M_ERR cannot be calculated
    ]);
    await calibrationRecordService.updateDraftRecord(recordId, { environment: [] }); // the required temperature is missing
    editJobItem({ certificateNumber: '' });

    const preview = await calibrationRecordService.buildDraftPreview(await readDraft(recordId));

    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(error).toBeInstanceOf(RecordNotCommittableError);
    expect(preview.issues).toEqual((error as RecordNotCommittableError).issues);
    expect(preview.issues).toEqual([
      "Environment: 'Round 1' has no temperature.",
      'Certificate number is blank on the Job item. Fill it in on the Job, then commit again.',
      'Row 2, M_F: M_R has no value yet.',
      "Row 2, M_ERR: M_ERR has no value because its dependency 'M_F' does not have a value.",
      'Summary SUMMARY_FMAX: M_F is not filled in for every row yet.',
    ]);

    // Cells without an error are computed. Row 2's M_F and M_ERR have an error,
    // so they are absent from that row, exactly as commit leaves them out.
    expect(preview.record.rows).toEqual([
      { M_STDSEL: STD_A, M_NOM: 25, M_R: 2.5, M_F: 10 * 2.5 * 1, M_ERR: 10 * 2.5 * 1 - 25, M_RES: 0.01 * 1 },
      { M_STDSEL: STD_A, M_NOM: 50, M_R: null, M_RES: 0.01 * 1 },
    ]);
    // A summary field with an error is left out of the summary the same way.
    expect(preview.record.summary).toEqual({ NPTS: 2 });
    // Commit refused: still a draft, no number.
    expect((await readDraft(recordId)).recordNumber).toBeUndefined();
  });
});

describe('buildDraftPreview — the Job item as it is now (P6)', () => {
  it('6. a Job edited after the draft was created: the preview shows the edited values and evaluates with the edited resolution', async () => {
    const { recordId } = await setupPlainDraft();
    editJobItem({
      certificateNumber: '  CERT-EDITED-9 ',
      calibrationDate: '2026-10-11',
      calibrationMethods: 'Method edited',
      resolution: '0.5',
      unit: 'kN',
    });
    const draft = await readDraft(recordId);
    // The draft itself still holds what the Job said when it was created.
    expect(draft.contextSnapshot.item).toMatchObject({ certificateNumber: 'CERT-TEST-001', resolution: '0.01', unit: 'N' });

    const preview = await calibrationRecordService.buildDraftPreview(draft);
    expect(preview.issues).toEqual([]);
    expect(preview.record.contextSnapshot.item).toMatchObject({
      certificateNumber: 'CERT-EDITED-9', // trimmed, as commit freezes it
      calibrationDate: '2026-10-11',
      calibrationMethods: 'Method edited',
      resolution: '0.5',
      unit: 'kN',
    });
    // UUC_RES * UUC_TO_N with the edited resolution and unit: 0.5 kN in N.
    expect(preview.record.rows.map((row) => row.M_RES)).toEqual([0.5 * 1000, 0.5 * 1000]);

    const committed = await commitAndRead(recordId);
    expect(frozenValues(preview.record)).toEqual(frozenValues(committed));
  });
});

describe('buildDraftPreview — the result is still a draft', () => {
  it('7. status draft, no record number, no committedAt', async () => {
    const { recordId } = await setupPlainDraft();
    const preview = await calibrationRecordService.buildDraftPreview(await readDraft(recordId));
    expect(preview.record.status).toBe('draft');
    expect(preview.record.recordNumber).toBeUndefined();
    expect(preview.record.committedAt).toBeUndefined();
    expect(preview.record.committedBy).toBeUndefined();
  });
});

describe('buildDraftPreview — what commit refuses or throws on', () => {
  it('a standard that cannot be loaded is listed exactly as commit lists it (owner ruling 2026-10-12)', async () => {
    const { recordId } = await setupPlainDraft([
      { M_STDSEL: STD_A, M_NOM: 25, M_R: 2.5 },
      { M_STDSEL: STD_MISSING, M_NOM: 50, M_R: 5 },
    ]);
    const preview = await calibrationRecordService.buildDraftPreview(await readDraft(recordId));

    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(error).toBeInstanceOf(RecordNotCommittableError);
    expect(preview.issues).toEqual((error as RecordNotCommittableError).issues);
    expect(preview.issues[0]).toBe(
      `A row references reference standard '${STD_MISSING}', which could not be loaded. Reopen the record and re-select it.`,
    );
  });

  it('a Job item that cannot be read throws, with the message commit gives', async () => {
    const { recordId } = await setupPlainDraft();
    const entry = store().get(`jobs/${JOB_ID}`)!;
    store().set(`jobs/${JOB_ID}`, { data: { ...entry.data, equipment: [] }, version: entry.version + 1 });
    const draft = await readDraft(recordId);

    const commitError = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(commitError.message).toMatch(/is no longer on job/);
    await expect(calibrationRecordService.buildDraftPreview(draft)).rejects.toThrow(commitError.message);
  });

  it('a Job that cannot be read throws, with the message commit gives', async () => {
    const { recordId } = await setupPlainDraft();
    store().delete(`jobs/${JOB_ID}`);
    const draft = await readDraft(recordId);

    const commitError = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(commitError.message).toBe(`Job ${JOB_ID} not found`);
    await expect(calibrationRecordService.buildDraftPreview(draft)).rejects.toThrow(commitError.message);
  });

  it('only a draft is previewed this way', async () => {
    const { recordId } = await setupPlainDraft();
    const committed = await commitAndRead(recordId);
    await expect(calibrationRecordService.buildDraftPreview(committed)).rejects.toThrow(/Only a draft/);
  });
});
