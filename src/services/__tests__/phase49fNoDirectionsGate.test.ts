/**
 * phase49fNoDirectionsGate.test.ts
 *
 * Phase 49F, Task 1 (GATE). Written and run green BEFORE any 49F change, and
 * left unedited afterwards: it pins how a template WITHOUT directions records,
 * recalculates and commits today, so 49F can prove that path did not move.
 *
 * Pinned exactly (every key, every value):
 *   - the record document createDraftRecord, updateDraftRecord, commitRecord
 *     and createRevision write
 *   - the evaluated rows and summary a commit stores, and the issue list a
 *     commit refuses with when a value is missing
 *   - recalculateRecord's rows and summary, and environmentToEnvMap's map
 *   - verifyTemplate's result for a clean and a broken template
 *
 * The fixture uses every record-level input that exists before 49F: a
 * reference standard (STD_*), REPORT_TO_N, UUC_RES / UUC_TO_N, ENV_TEMP_R{n},
 * REC_*, a custom function, a converted column, an unused blank row, and
 * column aggregates in summary fields.
 *
 * Uses the same fake Firestore as calibrationRecordService.test.ts.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { CalibrationRecord, RecordInputField, RecorderTemplate } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { calibrationRecordService, RecordNotCommittableError } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { unitConversionRuleService } from '../unitConversionRuleService';
import { verifyTemplate } from '../recorderTemplateValidation';
import { environmentToEnvMap } from '../recordEnvironment';
import { recalculateRecord } from '../recordRecalculation';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

// ── Helpers ─────────────────────────────────────────────────────────────────

const TS = '<timestamp>';
const DATE = '<date>';

/** A deep copy with every Firestore Timestamp and every Date replaced by a marker. */
function normalize(value: unknown): unknown {
  if (value instanceof Date) return DATE;
  if (Array.isArray(value)) return value.map(normalize);
  if (value !== null && typeof value === 'object') {
    if (typeof (value as { toDate?: unknown }).toDate === 'function') return TS;
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, normalize(v)]));
  }
  return value;
}

/** Paths of every `undefined` value — real Firestore refuses them, in a transaction too. */
function undefinedPaths(value: unknown, path = ''): string[] {
  if (value === undefined) return [path];
  if (Array.isArray(value)) return value.flatMap((item, i) => undefinedPaths(item, `${path}[${i}]`));
  if (value !== null && typeof value === 'object' && typeof (value as { toDate?: unknown }).toDate !== 'function') {
    return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => undefinedPaths(v, path ? `${path}.${k}` : k));
  }
  return [];
}

function storedRecord(recordId: string) {
  const entry = store().get(`records/${recordId}`);
  if (!entry) throw new Error(`no record ${recordId}`);
  expect(undefinedPaths(entry.data)).toEqual([]);
  return normalize(entry.data);
}

// ── Fixtures ────────────────────────────────────────────────────────────────

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const EQUIP_ID = 'CAL-FRC-001';
const EQUATION_ID = 'eq-1-10N';
const STD_ID = `${EQUIP_ID}::${EQUATION_ID}`;
const TMP_ID = 'CAL-TMP-001';

const JOB_SNAPSHOT = {
  jobId: JOB_ID,
  title: 'Gate Job',
  customerName: 'Acme Labs',
  customerAddress: '123 Main St',
  customerContact: 'Jane Doe',
  customerEmail: 'jane@acme.test',
  customerPhone: '555-1234',
  assignedStaff: 'Tech One',
  receivedDate: '2026-01-01',
};

const ITEM_SNAPSHOT = {
  name: 'Universal Testing Machine',
  manufacturer: 'Acme',
  model: 'X100',
  serialNumber: 'SN-1',
  assetTag: 'AT-1',
  accessories: 'None',
  machineLocation: 'Lab A',
  resolution: '0.001',
  unit: 'kN',
  certificateNumber: 'CERT-TEST-001',
  calibrationDate: '2026-10-01',
};

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: { ...JOB_SNAPSHOT, equipment: [{ id: ITEM_ID, ...ITEM_SNAPSHOT, equipmentTypeId: EQTYPE_ID }] },
    version: 0,
  });
}

/** F = 10·R newtons: stored DESCENDING [10, 0], so STD_C1 = 10 and STD_TO_N = 1. */
function seedStandard() {
  store().set(`equipmentControl/${EQUIP_ID}`, {
    data: {
      name: 'Force transducer',
      category: 'FRC',
      serialNumber: 'SN-001',
      isReferenceStandard: true,
      status: 'active',
      lastCalibrationDate: '2026-01-15',
      nextCalibrationDate: '2027-01-15',
    },
    version: 0,
  });
  store().set(`equipmentControl/${EQUIP_ID}/conversionEquations/${EQUATION_ID}`, {
    data: {
      name: '1-10 N',
      inputUnit: 'mV/V',
      outputUnit: 'N',
      degree: 1,
      coefficients: [10, 0].map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
      divisor: 1,
      uCal: 0.047,
      createdAt: new Date('2026-01-15'),
    },
    version: 0,
  });
}

/** Phase 49H: the temperature instrument the draft names (H2). */
function seedThermometer() {
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
}

async function seedRule(): Promise<string> {
  return unitConversionRuleService.add({
    name: 'mV/V to %', fromUnit: 'mV/V', toUnit: '%', expression: 'VALUE * 100', active: true, createdBy: 'admin1',
  });
}

const RECORD_INPUTS: RecordInputField[] = [
  { id: 'INSP', label: 'No cracks', type: 'checkbox', mustBeTicked: true },
  { id: 'REV', label: 'Reversibility', type: 'checkbox' },
  { id: 'NOTE', label: 'Note', type: 'text' },
];

function gateTemplate(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 'tplGate',
    name: 'Gate template',
    equipmentTypeId: EQTYPE_ID,
    roundCount: 2,
    defaultRowCount: 3,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['GATE'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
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
          { id: 'X', label: 'Context', order: 6, type: 'formula', expression: 'ENV_TEMP_R1 + REC_REV' },
          { id: 'P', label: 'Percent', order: 7, type: 'formula', expression: 'pct(M_ERR, M_NOM)' },
        ],
      },
    ],
    summaryFields: [
      { id: 'MAXERR', label: 'Max error', type: 'number', expression: 'col_max(M_ERR)' },
      { id: 'MEANF', label: 'Mean force', type: 'number', expression: 'col_mean(M_F)' },
      { id: 'TICKS', label: 'Ticks', type: 'number', expression: 'REC_INSP + REC_REV' },
    ],
    customFunctions: [{ name: 'pct', params: ['a', 'b'], expression: 'a / b * 100' }],
    recordInputs: RECORD_INPUTS,
    environmentRounds: [{ label: 'Start' }, { label: 'End' }],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'admin1',
    updatedBy: 'admin1',
    ...overrides,
  };
}

async function seedGateTemplate(): Promise<string> {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = gateTemplate();
  const id = await recorderTemplateService.createTemplate(input as any);
  await recorderTemplateService.publishTemplate(id, 'admin1');
  return id;
}

/** Two used rows and one the technician never touched (dropped at commit). */
const ROWS: CalibrationRecord['rows'] = [
  { M_STDSEL: STD_ID, M_NOM: 0.025, M_R: 2.5 },
  { M_STDSEL: STD_ID, M_NOM: 0.05, M_R: 5.2 },
  {},
];
const ENVIRONMENT: CalibrationRecord['environment'] = [
  { roundIndex: 1, temperatureC: 21.5 },
  { roundIndex: 2, temperatureC: 21.7 },
];
const INPUT_VALUES = { INSP: true, REV: true, NOTE: 'base ok' };

// The expected values, written as the formulas compute them (same operand
// order, so the same IEEE results): STD_C1 = 10, STD_TO_N = 1 (N),
// REPORT_TO_N = 1000 (kN), UUC_RES = 0.001, UUC_TO_N = 1000 (kN).
const F1 = 10 * 2.5 * 1 / 1000;
const F2 = 10 * 5.2 * 1 / 1000;
const ERR1 = F1 - 0.025;
const ERR2 = F2 - 0.05;
const RES = 0.001 * 1000 / 1000;
const X = 21.5 + 1;
const P1 = ERR1 / 0.025 * 100;
const P2 = ERR2 / 0.05 * 100;
const MAXERR = Math.max(ERR1, ERR2);
const MEANF = (0 + F1 + F2) / 2;

const EVALUATED_ROWS = [
  { M_STDSEL: STD_ID, M_NOM: 0.025, M_R: 2.5, M_F: F1, M_ERR: ERR1, M_RES: RES, M_X: X, M_P: P1 },
  { M_STDSEL: STD_ID, M_NOM: 0.05, M_R: 5.2, M_F: F2, M_ERR: ERR2, M_RES: RES, M_X: X, M_P: P2 },
];

async function createGateDraft(): Promise<{ templateId: string; recordId: string; ruleId: string }> {
  seedJob();
  seedStandard();
  seedThermometer();
  const ruleId = await seedRule();
  const templateId = await seedGateTemplate();
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  return { templateId, recordId, ruleId };
}

async function fillGateDraft(recordId: string) {
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: ROWS,
    environment: ENVIRONMENT,
    reportUnit: 'kN',
    recordInputs: INPUT_VALUES,
    environmentInstrumentId: TMP_ID,
  });
}

// ── Draft and update ────────────────────────────────────────────────────────

describe('49F gate — the draft document of a template without directions', () => {
  it('createDraftRecord writes exactly these fields', async () => {
    const { templateId, recordId } = await createGateDraft();
    expect(storedRecord(recordId)).toEqual({
      jobId: JOB_ID,
      itemId: ITEM_ID,
      equipmentTypeId: EQTYPE_ID,
      templateId,
      templateVersion: 1,
      contextSnapshot: { job: JOB_SNAPSHOT, item: { ...ITEM_SNAPSHOT, calibrationMethods: '' }, capturedAt: TS },
      environment: [],
      rows: [{}, {}, {}],
      summary: {},
      status: 'draft',
      createdBy: 'tech1',
      recordInputs: {},
      createdAt: TS,
    });
  });

  it('updateDraftRecord writes exactly the given fields', async () => {
    const { templateId, recordId } = await createGateDraft();
    await fillGateDraft(recordId);
    expect(storedRecord(recordId)).toEqual({
      jobId: JOB_ID,
      itemId: ITEM_ID,
      equipmentTypeId: EQTYPE_ID,
      templateId,
      templateVersion: 1,
      contextSnapshot: { job: JOB_SNAPSHOT, item: { ...ITEM_SNAPSHOT, calibrationMethods: '' }, capturedAt: TS },
      environment: ENVIRONMENT,
      rows: ROWS,
      summary: {},
      status: 'draft',
      createdBy: 'tech1',
      recordInputs: INPUT_VALUES,
      reportUnit: 'kN',
      environmentInstrumentId: TMP_ID,
      createdAt: TS,
    });
  });
});

// ── Commit ──────────────────────────────────────────────────────────────────

describe('49F gate — commitRecord for a template without directions', () => {
  it('writes exactly these fields: evaluated rows (blank row dropped), summary, snapshots', async () => {
    const { templateId, recordId, ruleId } = await createGateDraft();
    await fillGateDraft(recordId);

    const { recordNumber } = await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect(recordNumber).toBe('GATE-001');

    const conversion = (rowIndex: number, raw: number) => ({
      ruleId,
      ruleName: 'mV/V to %',
      expression: 'VALUE * 100',
      sourceUnit: 'mV/V',
      targetUnit: '%',
      rawValue: raw,
      convertedValue: raw * 100,
      capturedAt: TS,
    });

    expect(storedRecord(recordId)).toEqual({
      jobId: JOB_ID,
      itemId: ITEM_ID,
      equipmentTypeId: EQTYPE_ID,
      templateId,
      templateVersion: 1,
      // Phase 54A (owner ruling 2026-10-20)
      contextSnapshot: { job: { ...JOB_SNAPSHOT, assignedStaffName: 'Tech One' }, item: { ...ITEM_SNAPSHOT, calibrationMethods: '' }, capturedAt: TS },
      environment: ENVIRONMENT,
      rows: EVALUATED_ROWS,
      summary: { MAXERR, MEANF, TICKS: 2 },
      status: 'committed',
      createdBy: 'tech1',
      recordInputs: INPUT_VALUES,
      reportUnit: 'kN',
      environmentInstrumentId: TMP_ID,
      createdAt: TS,
      recordNumber: 'GATE-001',
      standardSnapshots: {
        [STD_ID]: {
          equipmentId: EQUIP_ID,
          equationId: EQUATION_ID,
          displayName: 'Force transducer — 1-10 N',
          equipmentName: 'Force transducer',
          equipmentCode: EQUIP_ID,
          coefficients: [0, 10],
          inputUnit: 'mV/V',
          outputUnit: 'N',
          uCal: 0.047,
          serialNumber: 'SN-001',
          calibrationDate: TS,
          dueDate: TS,
          capturedAt: TS,
        },
      },
      environmentInstrument: { equipmentId: TMP_ID, name: 'Thermometer', serialNumber: 'TMP-SN-1', capturedAt: TS },
      conversionSnapshots: {
        '0:M_ERR': conversion(0, ERR1),
        '1:M_ERR': conversion(1, ERR2),
      },
      committedAt: TS,
      committedBy: 'tech1',
    });
  });

  it('reads back through getRecordById with the same rows, summary and snapshots', async () => {
    const { recordId } = await createGateDraft();
    await fillGateDraft(recordId);
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.status).toBe('committed');
    expect(record!.rows).toEqual(EVALUATED_ROWS);
    expect(record!.summary).toEqual({ MAXERR, MEANF, TICKS: 2 });
    expect(record!.reportUnit).toBe('kN');
    expect(Object.keys(record!.conversionSnapshots!)).toEqual(['0:M_ERR', '1:M_ERR']);
    expect(record!.conversionSnapshots!['1:M_ERR'].capturedAt).toBeInstanceOf(Date);
    expect(record!.standardSnapshots![STD_ID].coefficients).toEqual([0, 10]);
    expect(record!.contextSnapshot.item).toEqual({ ...ITEM_SNAPSHOT, calibrationMethods: '' });
  });

  it('refuses a record with a missing value with exactly these issues, and writes nothing', async () => {
    const { recordId } = await createGateDraft();
    await calibrationRecordService.updateDraftRecord(recordId, {
      // Row 2's reading is cleared (null); round 2 has no temperature; INSP is not ticked.
      rows: [{ M_STDSEL: STD_ID, M_NOM: 0.025, M_R: 2.5 }, { M_STDSEL: STD_ID, M_NOM: 0.05, M_R: null }, {}],
      environment: [{ roundIndex: 1, temperatureC: 21.5 }],
      reportUnit: 'kN',
      recordInputs: { REV: true },
      environmentInstrumentId: TMP_ID,
    });
    const before = store().get(`records/${recordId}`)!;

    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(error).toBeInstanceOf(RecordNotCommittableError);
    expect((error as RecordNotCommittableError).issues).toEqual([
      "Environment: 'End' has no temperature.",
      "Machine condition Abnormal: 'No cracks' is not ticked. This record cannot be committed.",
      'Row 2, M_F: M_R has no value yet.',
      "Row 2, M_ERR: M_ERR has no value because its dependency 'M_F' does not have a value.",
      "Row 2, M_P: M_P has no value because its dependency 'M_ERR' does not have a value.",
      'Summary SUMMARY_MAXERR: M_ERR is not filled in for every row yet.',
      'Summary SUMMARY_MEANF: M_F is not filled in for every row yet.',
    ]);

    const after = store().get(`records/${recordId}`)!;
    expect(after.version).toBe(before.version);
    expect(after.data).toBe(before.data);
  });

  it('a missing reporting unit is reported on every cell that uses REPORT_TO_N', async () => {
    const { recordId } = await createGateDraft();
    await calibrationRecordService.updateDraftRecord(recordId, {
      rows: [{ M_STDSEL: STD_ID, M_NOM: 0.025, M_R: 2.5 }],
      environment: ENVIRONMENT,
      recordInputs: INPUT_VALUES,
      environmentInstrumentId: TMP_ID,
    });

    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    // Phase 49K correction: a column that failed in EVERY row is no longer
    // reported as unknown; the summary names it and takes its kind.
    expect((error as RecordNotCommittableError).issues).toEqual([
      'Row 1, M_F: REPORT_TO_N has no value yet.',
      "Row 1, M_ERR: M_ERR has no value because its dependency 'M_F' does not have a value.",
      'Row 1, M_RES: REPORT_TO_N has no value yet.',
      "Row 1, M_P: M_P has no value because its dependency 'M_ERR' does not have a value.",
      'Summary SUMMARY_MAXERR: SUMMARY_MAXERR has no value because M_ERR has no value in every row yet.',
      'Summary SUMMARY_MEANF: SUMMARY_MEANF has no value because M_F has no value in every row yet.',
    ]);
  });

  it('a reading missing from the row object (no key at all) is reported as not a known column', async () => {
    const { recordId } = await createGateDraft();
    await calibrationRecordService.updateDraftRecord(recordId, {
      rows: [{ M_STDSEL: STD_ID, M_NOM: 0.025, M_R: 2.5 }, { M_STDSEL: STD_ID, M_NOM: 0.05 }],
      environment: ENVIRONMENT,
      reportUnit: 'kN',
      recordInputs: INPUT_VALUES,
      environmentInstrumentId: TMP_ID,
    });

    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect((error as RecordNotCommittableError).issues).toEqual([
      "Row 2, M_F: 'M_R' is not a known column.",
      "Row 2, M_ERR: M_ERR has no value because its dependency 'M_F' does not have a value.",
      "Row 2, M_P: M_P has no value because its dependency 'M_ERR' does not have a value.",
      // Phase 49K correction (owner ruling): row 2's error is genuine, so the summaries are red too.
      'Summary SUMMARY_MAXERR: SUMMARY_MAXERR has no value because M_ERR has no value in every row yet.',
      'Summary SUMMARY_MEANF: SUMMARY_MEANF has no value because M_F has no value in every row yet.',
    ]);
  });
});

// ── Revision ────────────────────────────────────────────────────────────────

describe('49F gate — createRevision for a template without directions', () => {
  it('writes exactly these fields on the new draft and supersedes the original', async () => {
    const { templateId, recordId } = await createGateDraft();
    await fillGateDraft(recordId);
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const revisionId = await calibrationRecordService.createRevision(recordId, 'typo in a reading', 'tech1');
    expect(storedRecord(revisionId)).toEqual({
      jobId: JOB_ID,
      itemId: ITEM_ID,
      equipmentTypeId: EQTYPE_ID,
      templateId,
      templateVersion: 1,
      contextSnapshot: { job: JOB_SNAPSHOT, item: { ...ITEM_SNAPSHOT, calibrationMethods: '' }, capturedAt: TS },
      environment: ENVIRONMENT,
      rows: EVALUATED_ROWS,
      summary: {},
      status: 'draft',
      createdBy: 'tech1',
      recordInputs: INPUT_VALUES,
      environmentInstrumentId: TMP_ID,
      supersedes: recordId,
      revisionReason: 'typo in a reading',
      createdAt: TS,
    });

    const original = storedRecord(recordId) as Record<string, unknown>;
    expect(original.status).toBe('superseded');
    expect(original.supersededBy).toBe(revisionId);
  });
});

// ── Recalculation and the env map ───────────────────────────────────────────

describe('49F gate — live recalculation for a template without directions', () => {
  const STANDARDS = { [STD_ID]: { coefficients: [0, 10], outputUnit: 'N', uCal: 0.047 } };
  const UUC = { uucResolution: '0.001', uucUnit: 'kN' };
  const REC = { checkboxIds: ['INSP', 'REV'], values: INPUT_VALUES };

  it('environmentToEnvMap gives exactly this map, in this key order', () => {
    const env = environmentToEnvMap(ENVIRONMENT, 'kN', UUC, REC);
    expect(Object.keys(env)).toEqual([
      'ENV_TEMP_R1', 'ENV_TEMP_R2', 'REPORT_TO_N', 'UUC_RES', 'UUC_TO_N', 'REC_INSP', 'REC_REV',
    ]);
    expect(env).toEqual({
      ENV_TEMP_R1: 21.5, ENV_TEMP_R2: 21.7, REPORT_TO_N: 1000, UUC_RES: 0.001, UUC_TO_N: 1000, REC_INSP: 1, REC_REV: 1,
    });
    expect(environmentToEnvMap(ENVIRONMENT)).toEqual({ ENV_TEMP_R1: 21.5, ENV_TEMP_R2: 21.7, REPORT_TO_N: null });
  });

  it('recalculateRecord gives exactly these rows and summary', () => {
    const result = recalculateRecord(gateTemplate(), ROWS, ENVIRONMENT, STANDARDS, 'kN', UUC, REC);
    expect(result.computedRows).toEqual([
      EVALUATED_ROWS[0],
      EVALUATED_ROWS[1],
      // The blank row: nothing, not even the formulas that read no row value (Phase 49L).
      {},
    ]);
    expect(result.rowResults[2]).toEqual({
      M_F: { value: null },
      M_ERR: { value: null },
      M_RES: { value: null },
      M_X: { value: null },
      M_P: { value: null },
    });
    // Phase 49K: the blank row no longer holds the summaries; they are the committed numbers.
    expect(result.summary).toEqual({ MAXERR: { value: MAXERR }, MEANF: { value: MEANF }, TICKS: { value: 2 } });
  });

  it('recalculateRecord over the used rows only gives the committed numbers', () => {
    const result = recalculateRecord(gateTemplate(), ROWS.slice(0, 2), ENVIRONMENT, STANDARDS, 'kN', UUC, REC);
    expect(result.computedRows).toEqual(EVALUATED_ROWS);
    expect(result.summary).toEqual({ MAXERR: { value: MAXERR }, MEANF: { value: MEANF }, TICKS: { value: 2 } });
  });

  it('recalculateRecord with only the required arguments reads REC_* as 0 and UUC_* / REPORT_TO_N as empty', () => {
    const result = recalculateRecord(gateTemplate(), ROWS.slice(0, 1), ENVIRONMENT);
    expect(result.rowResults[0].M_X).toEqual({ value: 21.5 });
    expect(result.rowResults[0].M_RES).toEqual({
      value: null, error: { kind: 'awaiting-input', message: 'UUC_RES has no value yet.' },
    });
    expect(result.summary.TICKS).toEqual({ value: 0 });
  });
});

// ── Verify ──────────────────────────────────────────────────────────────────

describe('49F gate — verifyTemplate for a template without directions', () => {
  it('the gate template verifies clean', () => {
    expect(verifyTemplate(gateTemplate())).toEqual([]);
  });

  it('a broken template gives exactly these issues', () => {
    const broken = gateTemplate({
      sections: [
        {
          id: 'M', label: 'Measurement', order: 0,
          columns: [
            { id: 'R', label: 'Reading', order: 0, type: 'number' },
            { id: 'F', label: 'Force', order: 1, type: 'formula', expression: 'M_RR * 2' },
          ],
        },
      ],
      summaryFields: [{ id: 'S', label: 'S', type: 'number', expression: 'REC_NOPE + col_max(M_F)' }],
      customFunctions: [],
    });
    expect(verifyTemplate(broken).map((issue) => issue.message)).toEqual([
      "M_F: 'M_RR' is not a column in this template. Did you mean 'M_R'?",
      "SUMMARY_S: 'REC_NOPE' is not a record-input checkbox in this template.",
    ]);
  });
});
