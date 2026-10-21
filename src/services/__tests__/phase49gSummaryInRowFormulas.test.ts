/**
 * phase49gSummaryInRowFormulas.test.ts
 *
 * Phase 49G, Task 5: a column formula may read a summary field built only from
 * typed columns (row-visible), e.g. `M_U1 / SUMMARY_FN * 100` with
 * `FN = col_max(M_PT)` (owner decision G1: F_N is the highest calibration
 * point). Such a field is evaluated BEFORE the rows, over the rows that hold
 * data, and the summary pass reuses that result.
 *
 *   - evaluateMockup: values per row, blank rows do not block FN, error kinds
 *   - the evaluator's row context with a summary map
 *   - Verify: the issue for a summary that reads a formula column
 *   - directions: a different FN per direction through recalculateRecord
 *   - commit stores the right row values (record path and directions path)
 *   - a template where no row reads SUMMARY_ is byte-identical to before 49G
 *   - the trace of a row cell that reads SUMMARY_FN
 *
 * Uses the same fake Firestore as calibrationRecordService.test.ts.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { CalibrationRecord, RecordColumn, RecorderTemplate, SummaryField } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import {
  evaluate,
  parseExpression,
  validateColumnFormulas,
  validateExpression,
  type CellValue,
  type ComputedTraceNode,
  type TemplateShape,
} from '../../modules/recorder/formula';
import { evaluateMockup, isRowEmpty, type MockupResult } from '../recorderTemplateMockup';
import { evaluateMockup as evaluateMockupBefore49G } from './phase49gPre49GMockup';
import { directionIds, verifyTemplate } from '../recorderTemplateValidation';
import { recalculateRecord } from '../recordRecalculation';
import { traceRecord } from '../recordCalculationTrace';
import { calibrationRecordService, RecordNotCommittableError } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

// ── Fixtures ────────────────────────────────────────────────────────────────

const PT: RecordColumn = { id: 'PT', label: 'Point', order: 0, type: 'number' };
const U1: RecordColumn = { id: 'U1', label: 'Reading', order: 1, type: 'number' };
/** a = r / F_N, as a percentage. */
const A: RecordColumn = { id: 'A', label: 'Relative', order: 2, type: 'formula', expression: 'M_U1 / SUMMARY_FN * 100' };
/** The owner's Test Data check: PT / SUMMARY_FN * 100. */
const P: RecordColumn = { id: 'P', label: 'Percent of F_N', order: 3, type: 'formula', expression: 'M_PT / SUMMARY_FN * 100' };
const FN: SummaryField = { id: 'FN', label: 'F_N', type: 'number', expression: 'col_max(M_PT)' };

function template(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 'tpl49g',
    name: 'Phase 49G',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 3,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['G'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [{ id: 'M', label: 'Points', order: 0, columns: [PT, U1, A, P] }],
    summaryFields: [FN],
    customFunctions: [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'admin1',
    updatedBy: 'admin1',
    ...overrides,
  };
}

function withSummaryFields(summaryFields: SummaryField[], extraColumns: RecordColumn[] = []): RecorderTemplate {
  return template({
    summaryFields,
    sections: [{ id: 'M', label: 'Points', order: 0, columns: [PT, U1, A, P, ...extraColumns] }],
  });
}

const BLANK = { M_PT: null, M_U1: null };

// ── evaluateMockup ──────────────────────────────────────────────────────────

describe('evaluateMockup — a column formula reading SUMMARY_FN', () => {
  it('gives the right value in every row, and blank rows do not block FN', () => {
    const result = evaluateMockup(
      template(),
      [{ M_PT: 10, M_U1: 10.1 }, BLANK, { M_PT: 20, M_U1: 19.8 }, { M_PT: 50, M_U1: 50.5 }, BLANK],
      {},
    );
    expect(result.summary.FN).toEqual({ value: 50 });
    expect(result.rows[0].M_A).toEqual({ value: 10.1 / 50 * 100 });
    expect(result.rows[2].M_A).toEqual({ value: 19.8 / 50 * 100 });
    expect(result.rows[3].M_A).toEqual({ value: 50.5 / 50 * 100 });
    // The owner's check: 20, 40, 100.
    expect([0, 2, 3].map((i) => result.rows[i].M_P.value)).toEqual([10 / 50 * 100, 20 / 50 * 100, 50 / 50 * 100]);
    // A blank row has no point of its own, so its cells show nothing (Phase 49L).
    expect(result.rows[1].M_P).toEqual({ value: null });
    expect(result.rows[4].M_A).toEqual({ value: null });
  });

  it('the summary pass reuses the pre-row value; a field the rows do not read skips the blank row too (49K)', () => {
    const t = withSummaryFields([FN, { id: 'MINPT', label: 'min', type: 'number', expression: 'col_min(M_PT)' }]);
    const result = evaluateMockup(t, [{ M_PT: 10, M_U1: 1 }, BLANK], {});
    // Over ALL rows FN would wait for the blank row; it shows the value the rows used.
    expect(result.summary.FN).toEqual({ value: 10 });
    // MINPT is not read by any row, so it is evaluated after the rows — since
    // Phase 49K over the rows that hold data, so the blank row does not hold it.
    expect(result.summary.MINPT).toEqual({ value: 10 });
  });

  it('a later summary field can read FN, and FN can be read through another field', () => {
    const t = withSummaryFields(
      [
        FN,
        { id: 'HALF', label: 'half', type: 'number', expression: 'SUMMARY_FN / 2' },
        { id: 'MAXA', label: 'max a', type: 'number', expression: 'col_max(M_A) + SUMMARY_HALF * 0' },
      ],
      [{ id: 'H', label: 'h', order: 4, type: 'formula', expression: 'M_PT / SUMMARY_HALF' }],
    );
    const result = evaluateMockup(t, [{ M_PT: 10, M_U1: 5 }, { M_PT: 40, M_U1: 30 }], {});
    expect(result.summary.HALF).toEqual({ value: 20 });
    expect(result.rows.map((r) => r.M_H.value)).toEqual([10 / 20, 40 / 20]);
    expect(result.summary.MAXA).toEqual({ value: Math.max(5 / 40 * 100, 30 / 40 * 100) + 20 * 0 });
  });

  it('FN waiting for input makes every row that reads it wait too, through resolveRowError', () => {
    // No row holds data yet.
    const empty = evaluateMockup(template(), [BLANK, BLANK], {});
    expect(empty.summary.FN).toEqual({
      value: null,
      error: { kind: 'awaiting-input', message: 'col_max(M_PT) has no rows to work with yet.' },
    });

    // Rows hold data, but FN reads a record value that is not set.
    const t = withSummaryFields([{ ...FN, expression: 'col_max(M_PT) * UUC_TO_N' }]);
    const result = evaluateMockup(t, [{ M_PT: 10, M_U1: 1 }], { UUC_TO_N: null });
    expect(result.summary.FN.error).toEqual({ kind: 'awaiting-input', message: 'UUC_TO_N has no value yet.' });
    expect(result.rows[0].M_A).toEqual({
      value: null,
      error: { kind: 'awaiting-input', message: "M_A has no value because its dependency 'SUMMARY_FN' does not have a value." },
    });
  });

  it('FN failing as invalid makes every row that reads it invalid too, and a column reading THAT cascades', () => {
    const t = withSummaryFields(
      [{ ...FN, expression: 'col_max(M_PT) / 0' }],
      [{ id: 'B', label: 'b', order: 4, type: 'formula', expression: 'M_A * 2' }],
    );
    const result = evaluateMockup(t, [{ M_PT: 10, M_U1: 1 }], {});
    expect(result.summary.FN).toEqual({ value: null, error: { kind: 'invalid-computation', message: 'Division by zero.' } });
    expect(result.rows[0].M_A).toEqual({
      value: null,
      error: { kind: 'invalid-computation', message: "M_A has no value because its dependency 'SUMMARY_FN' does not have a value." },
    });
    expect(result.rows[0].M_B).toEqual({
      value: null,
      error: { kind: 'invalid-computation', message: "M_B has no value because its dependency 'M_A' does not have a value." },
    });
  });

  it('a row still cannot read a summary field that reads a formula column', () => {
    const t = withSummaryFields([{ ...FN, expression: 'col_max(M_A)' }]);
    const result = evaluateMockup(t, [{ M_PT: 10, M_U1: 1 }], {});
    expect(result.rows[0].M_A).toEqual({
      value: null,
      error: { kind: 'invalid-computation', message: 'Summary fields cannot be used in column formulas.' },
    });
  });

  it('report blocks still see FN, unchanged', () => {
    const t = template({
      reportBlocks: [
        {
          id: 'BUD', label: 'Budget', order: 0, kind: 'table',
          columns: [{ id: 'X', label: 'x', order: 0, type: 'formula', expression: 'SUMMARY_FN * 2' }],
        } as any,
      ],
    });
    const result = evaluateMockup(t, [{ M_PT: 7, M_U1: 1 }], {}, {}, { BUD: [{}] });
    expect(result.blocks.BUD[0].BUD_X).toEqual({ value: 14 });
  });
});

// ── The evaluator's row context ─────────────────────────────────────────────

describe('evaluator — SUMMARY_ in row context', () => {
  const row = (source: string, summary?: Record<string, CellValue>) =>
    evaluate(parseExpression(source), { kind: 'row', row: { M_PT: 10 }, env: {}, summary, customFunctions: {} });
  const fails = (fn: () => unknown) => {
    try {
      fn();
    } catch (error) {
      return { kind: (error as { kind: string }).kind, message: (error as Error).message };
    }
    throw new Error('expected an error');
  };

  it('reads a key that is present', () => {
    expect(row('M_PT / SUMMARY_FN', { SUMMARY_FN: 50 })).toBe(10 / 50);
  });

  it('refuses with the pre-49G message when the key is absent or no map is given', () => {
    const refusal = { kind: 'invalid-computation', message: 'Summary fields cannot be used in column formulas.' };
    expect(fails(() => row('SUMMARY_FN'))).toEqual(refusal);
    expect(fails(() => row('SUMMARY_FN', {}))).toEqual(refusal);
    expect(fails(() => row('SUMMARY_X', { SUMMARY_FN: 50 }))).toEqual(refusal);
  });

  it('a null value reads awaiting-input', () => {
    expect(fails(() => row('SUMMARY_FN', { SUMMARY_FN: null }))).toEqual({
      kind: 'awaiting-input',
      message: 'SUMMARY_FN has no value yet.',
    });
  });
});

// ── Verify ──────────────────────────────────────────────────────────────────

describe('Verify', () => {
  it('accepts a column formula reading a summary built from typed columns', () => {
    expect(verifyTemplate(template())).toEqual([]);
  });

  it('explains why a summary that reads a formula column cannot be used in a column formula', () => {
    expect(verifyTemplate(withSummaryFields([{ ...FN, expression: 'col_max(M_A)' }]))).toEqual([
      {
        message:
          "M_A: Summary fields can only be used in other summary fields and report blocks, not in column formulas. SUMMARY_FN reads formula column M_A, so it can't be used in a column formula. Only a summary built from typed columns can.",
        line: 1,
        column: 8,
      },
      {
        message:
          "M_P: Summary fields can only be used in other summary fields and report blocks, not in column formulas. SUMMARY_FN reads formula column M_A, so it can't be used in a column formula. Only a summary built from typed columns can.",
        line: 1,
        column: 8,
      },
    ]);
  });

  it('names a summary field that does not exist, suggesting only those a column may read', () => {
    const t = withSummaryFields(
      [FN, { id: 'FM', label: 'fm', type: 'number', expression: 'col_max(M_A)' }],
      [{ id: 'C', label: 'c', order: 4, type: 'formula', expression: 'M_PT / SUMMARY_FX' }],
    );
    expect(verifyTemplate(t)).toEqual([
      { message: "M_C: 'SUMMARY_FX' is not a summary field in this template. Did you mean 'FN'?", line: 1, column: 8 },
    ]);
  });
});

// ── Directions ──────────────────────────────────────────────────────────────

const DIRECTIONS = [
  { id: 'T', label: 'Tension', enabledBy: 'TENS' },
  { id: 'C', label: 'Compression', enabledBy: 'COMP' },
];
const RECORD_INPUTS = [
  { id: 'TENS', label: 'Tension performed', type: 'checkbox' as const },
  { id: 'COMP', label: 'Compression performed', type: 'checkbox' as const },
];
const REC = { checkboxIds: ['TENS', 'COMP'], values: { TENS: true, COMP: true } };
const ENVIRONMENT: CalibrationRecord['environment'] = [{ roundIndex: 1, temperatureC: 21.5 }];

function directionsTemplate(): RecorderTemplate {
  return template({ directions: DIRECTIONS, recordInputs: RECORD_INPUTS });
}

const T_ROWS = [{ M_PT: 10, M_U1: 10.2 }, { M_PT: 20, M_U1: 20.1 }, {}];
const C_ROWS = [{ M_PT: 5, M_U1: 5.1 }, {}, { M_PT: 40, M_U1: 39.6 }];

describe('directions — FN per direction through recalculateRecord', () => {
  const recalc = (rows: typeof T_ROWS, current: string) =>
    recalculateRecord(directionsTemplate(), rows, ENVIRONMENT, {}, 'N', {}, REC, {
      directionIds: directionIds(directionsTemplate()),
      current,
    });

  it('each direction gets its own FN, and its rows use it', () => {
    const t = recalc(T_ROWS, 'T');
    const c = recalc(C_ROWS, 'C');
    expect(t.summary.FN).toEqual({ value: 20 });
    expect(c.summary.FN).toEqual({ value: 40 });
    expect(t.computedRows.map((r) => r.M_A ?? null)).toEqual([10.2 / 20 * 100, 20.1 / 20 * 100, null]);
    expect(c.computedRows.map((r) => r.M_A ?? null)).toEqual([5.1 / 40 * 100, null, 39.6 / 40 * 100]);
  });
});

// ── Commit ──────────────────────────────────────────────────────────────────

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const TMP_ID = 'CAL-TMP-001';

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Phase 49G',
      customerName: 'Acme Labs',
      startDate: '2026-01-01',
      assignedStaff: 'Tech One', // Phase 54A (owner pre-approval 2026-10-20)
      equipment: [{ id: ITEM_ID, name: 'UTM', resolution: '0.1', unit: 'N', certificateNumber: 'CERT-TEST-001', calibrationDate: '2026-10-01', equipmentTypeId: 'eqtype1' }],
    },
    version: 0,
  });
  // Phase 49H: the temperature instrument every draft names (H2).
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
}

async function seedTemplate(t: RecorderTemplate): Promise<void> {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = t;
  const id = await recorderTemplateService.createTemplate(input as any);
  await recorderTemplateService.publishTemplate(id, 'admin1');
}

describe('commitRecord stores the row values computed from FN', () => {
  it('record path: blank rows dropped, every row divided by the highest point', async () => {
    seedJob();
    await seedTemplate(template());
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    await calibrationRecordService.updateDraftRecord(recordId, {
      rows: [{ M_PT: 10, M_U1: 10.1 }, {}, { M_PT: 50, M_U1: 50.5 }],
      environment: ENVIRONMENT,
      environmentInstrumentId: TMP_ID,
      reportUnit: 'N',
    });

    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.status).toBe('committed');
    expect(record!.rows).toEqual([
      { M_PT: 10, M_U1: 10.1, M_A: 10.1 / 50 * 100, M_P: 10 / 50 * 100 },
      { M_PT: 50, M_U1: 50.5, M_A: 50.5 / 50 * 100, M_P: 50 / 50 * 100 },
    ]);
    expect(record!.summary).toEqual({ FN: 50 });
  });

  it('record path: a point with no reading is refused with the usual issue, FN itself is fine', async () => {
    seedJob();
    await seedTemplate(template());
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    await calibrationRecordService.updateDraftRecord(recordId, {
      rows: [{ M_PT: 10, M_U1: null }, { M_PT: 50, M_U1: 50.5 }],
      environment: ENVIRONMENT,
      environmentInstrumentId: TMP_ID,
      reportUnit: 'N',
    });
    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(error).toBeInstanceOf(RecordNotCommittableError);
    expect((error as RecordNotCommittableError).issues).toEqual(['Row 1, M_A: M_U1 has no value yet.']);
  });

  it('directions path: each ticked direction stores rows computed from its own FN', async () => {
    seedJob();
    await seedTemplate(directionsTemplate());
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    await calibrationRecordService.updateDraftRecord(recordId, {
      directions: { T: { rows: T_ROWS, reportUnit: 'N' }, C: { rows: C_ROWS, reportUnit: 'N' } },
      environment: ENVIRONMENT,
      environmentInstrumentId: TMP_ID,
      recordInputs: { TENS: true, COMP: true },
    });

    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.directions!.T.rows).toEqual([
      { M_PT: 10, M_U1: 10.2, M_A: 10.2 / 20 * 100, M_P: 10 / 20 * 100 },
      { M_PT: 20, M_U1: 20.1, M_A: 20.1 / 20 * 100, M_P: 20 / 20 * 100 },
    ]);
    expect(record!.directions!.C.rows).toEqual([
      { M_PT: 5, M_U1: 5.1, M_A: 5.1 / 40 * 100, M_P: 5 / 40 * 100 },
      { M_PT: 40, M_U1: 39.6, M_A: 39.6 / 40 * 100, M_P: 40 / 40 * 100 },
    ]);
    expect(record!.directions!.T.summary).toEqual({ FN: 20 });
    expect(record!.directions!.C.summary).toEqual({ FN: 40 });
  });
});

// ── Byte-identical when no row reads SUMMARY_ ───────────────────────────────

function cal(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return template({
    sections: [
      {
        id: 'CAL', label: 'Calibration', order: 0,
        columns: [
          { id: 'NOM', label: 'Nominal', order: 0, type: 'number' },
          { id: 'IND', label: 'Indicated', order: 1, type: 'number' },
          { id: 'NOTE', label: 'Note', order: 2, type: 'text' },
          { id: 'ERR', label: 'Error', order: 3, type: 'formula', expression: 'CAL_IND - CAL_NOM' },
          { id: 'PCT', label: 'Percent', order: 4, type: 'formula', expression: 'pct(CAL_ERR, CAL_NOM)' },
          { id: 'T', label: 'Temp', order: 5, type: 'formula', expression: 'CAL_ERR * 0 + ENV_TEMP_R1' },
        ],
      },
    ],
    summaryFields: [
      { id: 'MAXDEV', label: 'Max', type: 'number', expression: 'col_max(CAL_ERR)' },
      { id: 'MAXNOM', label: 'Max nominal', type: 'number', expression: 'col_max(CAL_NOM)' },
      { id: 'REL', label: 'Rel', type: 'number', expression: 'SUMMARY_MAXDEV / SUMMARY_MAXNOM' },
      { id: 'VERDICT', label: 'Verdict', type: 'text', expression: '"PASS" if SUMMARY_MAXDEV <= 1 else "FAIL"' },
      { id: 'COUNT', label: 'Count', type: 'number', expression: 'col_count(CAL_NOTE)' },
      { id: 'BROKEN', label: 'Broken', type: 'number', expression: 'col_max(CAL_NOM' },
    ],
    customFunctions: [{ name: 'pct', params: ['a', 'b'], expression: 'a / b * 100' }],
    ...overrides,
  });
}

const ROW_SETS: Array<Array<Record<string, CellValue>>> = [
  [],
  [{ CAL_NOM: 100, CAL_IND: 100.2, CAL_NOTE: 'a' }, { CAL_NOM: 200, CAL_IND: 199.5, CAL_NOTE: 'b' }],
  [{ CAL_NOM: 100, CAL_IND: 100.2, CAL_NOTE: 'a' }, { CAL_NOM: null, CAL_IND: null, CAL_NOTE: null }],
  [{ CAL_NOM: 0, CAL_IND: 1, CAL_NOTE: 'zero' }, { CAL_NOM: 5, CAL_IND: null, CAL_NOTE: 'x' }],
  [{ CAL_NOM: 100, CAL_IND: 'oops', CAL_NOTE: 'text in a number' }],
];

describe('a template where no row reads SUMMARY_ is byte-identical to before 49G', () => {
  const templates: Array<[string, RecorderTemplate]> = [
    ['calibration template', cal()],
    // Summary fields on a loop: the order is cut short exactly as before.
    [
      'summary loop',
      cal({
        summaryFields: [
          { id: 'A', label: 'a', type: 'number', expression: 'SUMMARY_B + col_max(CAL_NOM)' },
          { id: 'B', label: 'b', type: 'number', expression: 'SUMMARY_A' },
          { id: 'C', label: 'c', type: 'number', expression: 'col_min(CAL_NOM)' },
        ],
      }),
    ],
    // A row formula reading a summary field that reads a formula column: refused at evaluation as before.
    [
      'non-row-visible SUMMARY_ in a row',
      cal({
        sections: [
          {
            id: 'CAL', label: 'Calibration', order: 0,
            columns: [
              { id: 'NOM', label: 'Nominal', order: 0, type: 'number' },
              { id: 'IND', label: 'Indicated', order: 1, type: 'number' },
              { id: 'ERR', label: 'Error', order: 2, type: 'formula', expression: 'CAL_IND - CAL_NOM' },
              { id: 'REL', label: 'Rel', order: 3, type: 'formula', expression: 'CAL_ERR / SUMMARY_MAXDEV' },
              { id: 'NEXT', label: 'Next', order: 4, type: 'formula', expression: 'CAL_REL * 2' },
            ],
          },
        ],
      }),
    ],
    [
      'report block',
      cal({
        reportBlocks: [
          {
            id: 'BUD', label: 'Budget', order: 0, kind: 'table',
            columns: [
              { id: 'V', label: 'v', order: 0, type: 'number' },
              { id: 'X', label: 'x', order: 1, type: 'formula', expression: 'BUD_V * SUMMARY_MAXDEV + col_mean(CAL_NOM)' },
            ],
          } as any,
        ],
      }),
    ],
  ];

  /**
   * Phase 49K's two rules, applied to the pre-49G result: summaries and blocks
   * read only the rows that hold data, and a summary that fails only because it
   * reads a summary that failed gets that one's kind and the "has no value
   * because its dependency" message. Everything else must still match byte for byte.
   *
   * Phase 49K correction, a third rule: an aggregate over a formula column that
   * failed in the filled rows takes that column's worst kind and says
   * "SUMMARY_<id> has no value because X has no value in every row yet." —
   * for "'X' is not a known column.", and for "X is not filled in for every row
   * yet." when X failed as invalid-computation.
   */
  function before49GWith49K(
    t: RecorderTemplate,
    rows: Array<Record<string, CellValue>>,
    env: Record<string, CellValue>,
    blockRows: Record<string, Array<Record<string, CellValue>>>,
  ): MockupResult {
    const all = evaluateMockupBefore49G(t, rows, env, {}, blockRows);
    const filled = evaluateMockupBefore49G(t, rows.filter((row) => !isRowEmpty(t, row as any)), env, {}, blockRows);
    const summary = filled.summary;
    const failedKinds = new Map<string, 'awaiting-input' | 'invalid-computation'>();
    for (const row of filled.rows) {
      for (const [column, cell] of Object.entries(row)) {
        if (cell.error && failedKinds.get(column) !== 'invalid-computation') failedKinds.set(column, cell.error.kind);
      }
    }
    for (const [id, result] of Object.entries(summary)) {
      const message = result.error?.message ?? '';
      const unknown = /^'([A-Z][A-Z0-9_]*)' is not a known column\.$/.exec(message);
      const notFilled = /^([A-Z][A-Z0-9_]*) is not filled in for every row yet\.$/.exec(message);
      const column = unknown?.[1] ?? notFilled?.[1];
      const kind = column ? failedKinds.get(column) : undefined;
      if (column && kind && (unknown || kind === 'invalid-computation')) {
        summary[id] = { value: null, error: { kind, message: `SUMMARY_${id} has no value because ${column} has no value in every row yet.` } };
      }
    }
    for (let changed = true; changed; ) {
      changed = false;
      for (const [id, result] of Object.entries(summary)) {
        const match = /^'SUMMARY_([A-Z][A-Z0-9]*)' is not a known summary field\.$/.exec(result.error?.message ?? '');
        const dependency = match ? summary[match[1]] : undefined;
        if (match && dependency?.error) {
          summary[id] = {
            value: null,
            error: {
              kind: dependency.error.kind,
              message: `SUMMARY_${id} has no value because its dependency 'SUMMARY_${match[1]}' does not have a value.`,
            },
          };
          changed = true;
        }
      }
    }
    // Phase 49L (L1): a blank row's formula cells are `{ value: null }`.
    const formulaKeys = new Set(t.sections.flatMap((s) => s.columns.filter((c) => c.type === 'formula').map((c) => `${s.id}_${c.id}`)));
    const allRows = all.rows.map((row, i) =>
      isRowEmpty(t, rows[i] as any)
        ? Object.fromEntries(Object.entries(row).map(([key, cell]) => [key, formulaKeys.has(key) ? { value: null } : cell]))
        : row,
    );
    return { rows: allRows, summary, blocks: filled.blocks };
  }

  for (const [name, t] of templates) {
    it(`${name}: rows, summary and blocks`, () => {
      for (const rows of ROW_SETS) {
        for (const env of [{}, { ENV_TEMP_R1: 21.5 }, { ENV_TEMP_R1: null }]) {
          const blockRows = { BUD: [{ BUD_V: 2 }, { BUD_V: null }] };
          const now = evaluateMockup(t, rows, env, {}, blockRows);
          const before = before49GWith49K(t, rows, env, blockRows);
          expect(JSON.stringify(now)).toBe(JSON.stringify(before));
        }
      }
    });
  }

  it('control: the comparison does tell 49G apart, for a template whose rows DO read SUMMARY_FN', () => {
    const rows = [{ M_PT: 10, M_U1: 10.1 }];
    expect(evaluateMockupBefore49G(template(), rows, {}).rows[0].M_A).toEqual({
      value: null,
      error: { kind: 'invalid-computation', message: 'Summary fields cannot be used in column formulas.' },
    });
    expect(evaluateMockup(template(), rows, {}).rows[0].M_A).toEqual({ value: 10.1 / 10 * 100 });
  });

  it('Verify issue lists: the 49G shape fields change nothing for such a template', () => {
    const t = cal({
      sections: [
        {
          id: 'CAL', label: 'Calibration', order: 0,
          columns: [
            { id: 'NOM', label: 'Nominal', order: 0, type: 'number' },
            { id: 'ERR', label: 'Error', order: 1, type: 'formula', expression: 'CAL_IND - CAL_NOM + col_max(CAL_NOM)' },
            { id: 'X', label: 'x', order: 2, type: 'formula', expression: 'CAL_ERR + STD_C1 + ENV_TEMP_R9 + nope(1)' },
          ],
        },
      ],
    });
    const before: TemplateShape = {
      columns: ['CAL_NOM', 'CAL_ERR', 'CAL_X'],
      roundCount: 1,
      summaryFieldIds: t.summaryFields.map((f) => f.id),
      customFunctions: [{ name: 'pct', params: ['a', 'b'] }],
      recordCheckboxIds: [],
      directionIds: [],
    };
    const now: TemplateShape = { ...before, rowSummaryIds: ['MAXNOM'], rowSummaryReasons: { MAXDEV: 'reads formula column CAL_ERR' } };
    const formulas = t.sections[0].columns
      .filter((c) => c.type === 'formula')
      .map((c) => ({ column: `CAL_${c.id}`, source: c.expression! }));
    expect(validateColumnFormulas(formulas, now)).toEqual(validateColumnFormulas(formulas, before));
    expect(validateColumnFormulas(formulas, now).issues.length).toBeGreaterThan(0);
    for (const field of t.summaryFields) {
      expect(validateExpression(field.expression, { context: 'summary', template: now })).toEqual(
        validateExpression(field.expression, { context: 'summary', template: before }),
      );
    }
  });
});

// ── Trace ───────────────────────────────────────────────────────────────────

describe('traceRecord — a row cell that reads SUMMARY_FN', () => {
  const rows = [{ M_PT: 10, M_U1: 10.1 }, BLANK, { M_PT: 50, M_U1: 50.5 }];

  it('shows the same value as evaluation, and SUMMARY_FN opens its own trace', () => {
    const trace = traceRecord({ template: template(), rows, env: {} });
    const evaluated = evaluateMockup(template(), rows, {});

    const cell = trace.rows[0].M_A;
    expect(cell.value).toBe(evaluated.rows[0].M_A.value);
    expect(cell.error).toBeNull();

    const fnLeaf = cell.inputs.find((n) => n.label === 'SUMMARY_FN') as ComputedTraceNode;
    expect(fnLeaf.provenance).toBe('computed');
    expect(fnLeaf.value).toBe(50);
    expect(fnLeaf.expression).toBe('col_max(M_PT)');
    expect(fnLeaf.origin).toEqual(trace.summary.FN.origin);
    expect(fnLeaf.inputs).toBe(trace.summary.FN.inputs);

    // FN was traced over the rows holding data, and names them by their place in the record.
    expect(trace.summary.FN.value).toBe(50);
    expect(trace.summary.FN.inputs.map((n) => [n.value, (n as { rowIndex: number | null }).rowIndex])).toEqual([
      [10, 0],
      [50, 2],
    ]);
  });

  it('a failing FN shows in the row cell, and its own trace says why', () => {
    const t = withSummaryFields([{ ...FN, expression: 'col_max(M_PT) / 0' }]);
    const trace = traceRecord({ template: t, rows, env: {} });
    expect(trace.summary.FN.error).toEqual({ kind: 'invalid-computation', message: 'Division by zero.' });
    const cell = trace.rows[0].M_A;
    expect(cell.value).toBeNull();
    const fnLeaf = cell.inputs.find((n) => n.label === 'SUMMARY_FN') as ComputedTraceNode;
    expect(fnLeaf.error).toEqual({ kind: 'awaiting-input', message: 'SUMMARY_FN has no value yet.' });
    expect(fnLeaf.expression).toBe(trace.summary.FN.expression);
  });
});
