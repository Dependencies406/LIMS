/**
 * phase67bRecordStandardFormulas.test.ts
 *
 * Phase 67B: per-record standard constants in formulas (RSTD_<ID>_K<n>).
 *   a. golden: the spec §2 stopwatch K1–K3 in a row formula, a summary field
 *      and a text placeholder give the exact numbers
 *   b. the three outcomes (not picked / missing K / not declared), and a {}
 *      map (a failed constants read) is an error, never 0
 *   c. the env map: markers and keys; absent = exactly as before
 *   d. Verify: undeclared, malformed, valid in every context; a section RSTD
 *      column still resolves; the row-visible summary rule
 *   e. View calculation: "Stopwatch K1", and a not-picked stopwatch listed as
 *      the missing input "Stopwatch"
 *   f. commit and draft preview read the snapshot; a later constant edit does
 *      not move a committed record; a missing K refuses the commit
 *   g. Force and Displacement: env map and every computed value identical with
 *      the new code path absent vs present-but-undeclared; Verify unchanged
 *   h. the record page's red line: which K's the formulas read, which are missing
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { RecordStandardSetting, RecorderTemplate, RecordRow } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { parseExpression } from '../../modules/recorder/formula/parser';
import { evaluate, type EvaluationContext } from '../../modules/recorder/formula/evaluator';
import { FormulaEvaluationError } from '../../modules/recorder/formula/errors';
import { validateExpression, type TemplateShape } from '../../modules/recorder/formula/validator';
import { traceExpression } from '../../modules/recorder/formula/trace';
import {
  declaredRecordStandards,
  environmentToEnvMap,
  recordStandardEnvFromKey,
  recordStandardEnvFromSnapshots,
  recordStandardEnvKey,
  type RecordStandardEnv,
} from '../recordEnvironment';
import { evaluateMockup } from '../recorderTemplateMockup';
import { recalculateRecord } from '../recordRecalculation';
import { traceRecord } from '../recordCalculationTrace';
import { rowVisibleSummaryIds, verifyTemplate } from '../recorderTemplateValidation';
import { collectRecordStandardConstantIndices, findMissingRecordStandardConstants } from '../referenceStandardOptions';
import { calibrationRecordService, RecordNotCommittableError } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { CROSSHEAD_TEMPLATE } from './fixtures/crossheadE2309Template';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
  vi.restoreAllMocks();
});

const STOPWATCH: RecordStandardSetting = { id: 'SW', label: 'Stopwatch', categories: ['ELC'] };
const SW_ID = 'CAL-ELC-001';
/** Spec §2: the stopwatch's K1–K3 on CAL-ELC-001. */
const SW_CONSTANTS = { k1: 0.0000018, k2: 0.00336, k3: 0.01 };

const PICKED: RecordStandardEnv = {
  declared: [{ id: 'SW', label: 'Stopwatch' }],
  picks: { SW: { equipmentId: SW_ID, constants: SW_CONSTANTS } },
};
const NOT_PICKED: RecordStandardEnv = { declared: [{ id: 'SW', label: 'Stopwatch' }], picks: {} };

/** A small speed-like template: the stopwatch read in a row, a summary field and a sentence. */
function speedTemplate(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 't67b',
    name: 'Speed (67B)',
    equipmentTypeId: 'eqtype1',
    // One round, required only when ENV is ticked — so a record needs no temperature.
    roundCount: 1,
    recordInputs: [{ id: 'ENV', label: 'Temperature recorded', type: 'checkbox' }],
    environmentRounds: [{ label: 'Start', requiredWhen: ['ENV'] }],
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['SPD'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'M',
        label: 'M',
        order: 0,
        columns: [
          { id: 'T', label: 'Time', order: 0, type: 'number' },
          { id: 'CAL', label: 'u_cal-t', order: 1, type: 'formula', expression: 'M_T * RSTD_SW_K1' },
          { id: 'DRF', label: 'u_drift-t', order: 2, type: 'formula', expression: 'RSTD_SW_K2 / 2' },
        ],
      },
    ],
    summaryFields: [{ id: 'RES', label: 'Resolution', type: 'number', expression: 'RSTD_SW_K3 * 3' }],
    customFunctions: [],
    reportBlocks: [{ id: 'TX', label: 'Text', order: 0, kind: 'text', columns: [], defaultRowCount: 0, text: 'Res {RSTD_SW_K3}' }],
    recordStandards: [STOPWATCH],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
    ...overrides,
  } as RecorderTemplate;
}

function rowContext(env: EvaluationContext['env']): EvaluationContext {
  return { kind: 'row', row: {}, env, std: null, customFunctions: {} };
}

function errorOf(source: string, env: EvaluationContext['env']): FormulaEvaluationError {
  try {
    evaluate(parseExpression(source), rowContext(env));
  } catch (error) {
    if (error instanceof FormulaEvaluationError) return error;
    throw error;
  }
  throw new Error(`Expected ${source} to raise a formula error`);
}

const envOf = (recordStandards?: RecordStandardEnv) => environmentToEnvMap([], null, {}, undefined, undefined, recordStandards);

// ── a. Golden ───────────────────────────────────────────────────────────────

describe('a. golden: spec §2 K1–K3 give the exact numbers', () => {
  it('row formulas, a summary field and a text placeholder', () => {
    const result = evaluateMockup(speedTemplate(), [{ M_T: 10 }], envOf(PICKED));
    expect(result.rows[0].M_CAL).toEqual({ value: 10 * 0.0000018 });
    expect(result.rows[0].M_DRF).toEqual({ value: 0.00336 / 2 });
    expect(result.summary.RES).toEqual({ value: 0.01 * 3 });
    expect(result.texts!.TX.text).toBe('Res 0.01');
    expect(result.texts!.TX.unresolved).toEqual([]);
  });

  it('every evaluation context reads the same value', () => {
    const env = envOf(PICKED);
    expect(evaluate(parseExpression('RSTD_SW_K1'), rowContext(env))).toBe(0.0000018);
    expect(evaluate(parseExpression('RSTD_SW_K2'), { kind: 'summary', rows: [], env, summary: {}, customFunctions: {} })).toBe(0.00336);
    expect(
      evaluate(parseExpression('RSTD_SW_K3'), { kind: 'block', block: {}, rows: [], env, summary: {}, customFunctions: {} } as EvaluationContext),
    ).toBe(0.01);
  });

  it('recalculateRecord passes them through (the live grid path)', () => {
    const result = recalculateRecord(speedTemplate(), [{ M_T: 10 }], [], {}, null, {}, undefined, undefined, PICKED);
    expect(result.rowResults[0].M_CAL.value).toBe(10 * 0.0000018);
    expect(result.summary.RES.value).toBe(0.01 * 3);
  });
});

// ── b. The three outcomes ───────────────────────────────────────────────────

describe('b. outcomes — never 0', () => {
  it('declared, nothing picked → awaiting-input naming the label', () => {
    const error = errorOf('RSTD_SW_K1', envOf(NOT_PICKED));
    expect(error.kind).toBe('awaiting-input');
    expect(error.message).toBe('No Stopwatch has been selected for this record yet, so RSTD_SW_K1 has no value.');
  });

  it('a cleared pick ("") is the same as none', () => {
    const env = envOf({ declared: NOT_PICKED.declared, picks: { SW: { equipmentId: '', constants: SW_CONSTANTS } } });
    expect(errorOf('RSTD_SW_K1', env).kind).toBe('awaiting-input');
    expect(env).not.toHaveProperty('RSTD_SW_K1');
  });

  it('picked, constant absent → invalid-computation naming the device', () => {
    const error = errorOf('RSTD_SW_K4', envOf(PICKED));
    expect(error.kind).toBe('invalid-computation');
    expect(error.message).toBe('Stopwatch CAL-ELC-001 has no constant K4.');
  });

  it('a {} constants map (a failed read) → every K is an error, never 0', () => {
    const env = envOf({ declared: NOT_PICKED.declared, picks: { SW: { equipmentId: SW_ID, constants: {} } } });
    for (const n of [1, 2, 3]) {
      const error = errorOf(`RSTD_SW_K${n}`, env);
      expect(error.kind).toBe('invalid-computation');
      expect(error.message).toBe(`Stopwatch CAL-ELC-001 has no constant K${n}.`);
    }
    const result = evaluateMockup(speedTemplate(), [{ M_T: 10 }], env);
    expect(result.rows[0].M_CAL.value).toBeNull();
    expect(result.rows[0].M_CAL.error!.kind).toBe('invalid-computation');
    expect(result.summary.RES.error!.message).toBe('Stopwatch CAL-ELC-001 has no constant K3.');
  });

  it('an id the template does not declare → invalid-computation', () => {
    for (const env of [envOf(PICKED), envOf(), envOf({ declared: [] })]) {
      const error = errorOf('RSTD_XX_K1', env);
      expect(error.kind).toBe('invalid-computation');
      expect(error.message).toBe("'RSTD_XX_K1' is not a per-record standard in this template.");
    }
  });

  it('a malformed name of a declared id → invalid-computation with the rule', () => {
    for (const name of ['RSTD_SW_X', 'RSTD_SW_K0', 'RSTD_SW_K', 'RSTD_SW_K01']) {
      const error = errorOf(name, envOf(PICKED));
      expect(error.kind).toBe('invalid-computation');
      expect(error.message).toBe(
        `'${name}' is not a valid per-record standard value. Write RSTD_SW_K followed by the constant's number, counting from 1.`,
      );
    }
  });

  it('the text placeholder of a not-picked stopwatch becomes a marker', () => {
    const result = evaluateMockup(speedTemplate(), [{ M_T: 10 }], envOf(NOT_PICKED));
    expect(result.texts!.TX.unresolved).toEqual(['RSTD_SW_K3']);
  });
});

// ── c. The env map ──────────────────────────────────────────────────────────

describe('c. environmentToEnvMap', () => {
  it('picked: two markers and one key per finite k<n>; other keys dropped', () => {
    const env = envOf({
      declared: [{ id: 'SW', label: 'Stopwatch' }],
      picks: { SW: { equipmentId: SW_ID, constants: { k1: 1, k3: 3, c2: 2, kx: 9, k0: 7, k4: Number.NaN } } },
    });
    expect(env).toEqual({
      REPORT_TO_N: null,
      UUC_RES: null,
      UUC_TO_N: null,
      'RSTD_SW#label': 'Stopwatch',
      'RSTD_SW#picked': SW_ID,
      RSTD_SW_K1: 1,
      RSTD_SW_K3: 3,
    });
  });

  it('not picked: the markers only', () => {
    expect(envOf(NOT_PICKED)).toEqual({
      REPORT_TO_N: null,
      UUC_RES: null,
      UUC_TO_N: null,
      'RSTD_SW#label': 'Stopwatch',
      'RSTD_SW#picked': null,
    });
  });

  it('absent, or nothing declared: exactly the map before 67B', () => {
    const before = environmentToEnvMap([{ roundIndex: 1, temperatureC: 20 }], 'kN', { uucResolution: '0.1', uucUnit: 'kN' });
    expect(environmentToEnvMap([{ roundIndex: 1, temperatureC: 20 }], 'kN', { uucResolution: '0.1', uucUnit: 'kN' }, undefined, undefined, undefined)).toEqual(before);
    expect(environmentToEnvMap([{ roundIndex: 1, temperatureC: 20 }], 'kN', { uucResolution: '0.1', uucUnit: 'kN' }, undefined, undefined, { declared: [] })).toEqual(before);
  });

  it('the hook key round-trips, and is "" when nothing is declared', () => {
    expect(recordStandardEnvKey(undefined)).toBe('');
    expect(recordStandardEnvKey({ declared: [] })).toBe('');
    expect(recordStandardEnvFromKey('')).toBeUndefined();
    expect(recordStandardEnvFromKey(recordStandardEnvKey(PICKED))).toEqual(PICKED);
  });

  it('declaredRecordStandards and recordStandardEnvFromSnapshots', () => {
    expect(declaredRecordStandards(speedTemplate())).toEqual([{ id: 'SW', label: 'Stopwatch' }]);
    expect(declaredRecordStandards(speedTemplate({ recordStandards: undefined }))).toBeUndefined();
    expect(recordStandardEnvFromSnapshots(speedTemplate({ recordStandards: undefined }), {})).toBeUndefined();
    expect(recordStandardEnvFromSnapshots(speedTemplate(), undefined)).toEqual(NOT_PICKED);
    expect(
      recordStandardEnvFromSnapshots(speedTemplate(), { SW: { equipmentId: SW_ID, constants: SW_CONSTANTS } }),
    ).toEqual(PICKED);
  });
});

// ── d. Verify ───────────────────────────────────────────────────────────────

const SHAPE: TemplateShape = {
  columns: ['M_T'],
  roundCount: 0,
  summaryFieldIds: [],
  customFunctions: [],
  recordStandardIds: ['SW'],
};

const messages = (source: string, context: 'row' | 'summary' | 'block' = 'row', template: TemplateShape = SHAPE, textPlaceholder = false) =>
  validateExpression(source, { context, template: { ...template, blockColumns: [] }, textPlaceholder }).issues.map(
    (issue) => issue.message,
  );

describe('d. Verify', () => {
  for (const context of ['row', 'summary', 'block'] as const) {
    it(`RSTD_SW_K1..K3 are valid in ${context} context`, () => {
      expect(messages('RSTD_SW_K1 + RSTD_SW_K2 + RSTD_SW_K3 + RSTD_SW_K12', context)).toEqual([]);
    });

    it(`an undeclared id is refused in ${context} context, with a suggestion`, () => {
      expect(messages('RSTD_SX_K1', context)).toEqual([
        "'RSTD_SX_K1' is not a per-record standard in this template. Did you mean 'RSTD_SW_K1'?",
      ]);
    });
  }

  it('valid as a text placeholder too', () => {
    expect(messages('RSTD_SW_K3', 'block', SHAPE, true)).toEqual([]);
  });

  it('a template with no recordStandards refuses every RSTD_ name, with no suggestion', () => {
    expect(messages('RSTD_SW_K1', 'row', { ...SHAPE, recordStandardIds: undefined })).toEqual([
      "'RSTD_SW_K1' is not a per-record standard in this template.",
    ]);
  });

  it('malformed names are refused with the rule', () => {
    for (const name of ['RSTD_SW_X', 'RSTD_SW_K0', 'RSTD_SW_K']) {
      expect(messages(name)).toEqual([
        `'${name}' is not a valid per-record standard value. Write RSTD_SW_K followed by the constant's number, counting from 1.`,
      ]);
    }
  });

  it('existence of k<n> is not checked at Verify (the device is picked at record entry)', () => {
    expect(messages('RSTD_SW_K99')).toEqual([]);
  });

  it('verifyTemplate end to end: the speed template passes; an undeclared id in each place is reported', () => {
    expect(verifyTemplate(speedTemplate()).map((issue) => issue.message)).toEqual([]);
    const bad = speedTemplate({
      summaryFields: [{ id: 'RES', label: 'Resolution', type: 'number', expression: 'RSTD_ZZ_K3' }],
      reportBlocks: [{ id: 'TX', label: 'Text', order: 0, kind: 'text', columns: [], defaultRowCount: 0, text: 'Res {RSTD_ZZ_K3}' }],
    });
    const found = verifyTemplate(bad).map((issue) => issue.message);
    expect(found.some((m) => m.startsWith('SUMMARY_RES:') && m.includes("'RSTD_ZZ_K3' is not a per-record standard"))).toBe(true);
    expect(found.some((m) => m.includes('{RSTD_ZZ_K3}') && m.includes("'RSTD_ZZ_K3' is not a per-record standard"))).toBe(true);
    expect(verifyTemplate(speedTemplate({ recordStandards: undefined })).length).toBeGreaterThan(0);
  });

  it('a section "RSTD" column (one underscore) still resolves as a column', () => {
    const template = speedTemplate({
      sections: [
        {
          id: 'RSTD',
          label: 'R',
          order: 0,
          columns: [
            { id: 'X', label: 'X', order: 0, type: 'number' },
            { id: 'Y', label: 'Y', order: 1, type: 'formula', expression: 'RSTD_X * 2 + RSTD_SW_K1' },
          ],
        },
      ],
      summaryFields: [],
      reportBlocks: [],
    });
    expect(verifyTemplate(template).map((issue) => issue.message)).toEqual([]);
    const result = evaluateMockup(template, [{ RSTD_X: 4 }], envOf(PICKED));
    expect(result.rows[0].RSTD_Y).toEqual({ value: 8 + 0.0000018 });
  });

  it('a summary field reading RSTD_ stays row-visible (two-underscore rule)', () => {
    const template = speedTemplate({
      summaryFields: [
        { id: 'K3', label: 'K3', type: 'number', expression: 'RSTD_SW_K3 * 2' },
        { id: 'BARE', label: 'Bare', type: 'number', expression: 'RSTD_X + 1' },
      ],
    });
    expect(rowVisibleSummaryIds(template)).toEqual(['K3']);
    const withRow = speedTemplate({
      sections: [
        {
          id: 'M',
          label: 'M',
          order: 0,
          columns: [
            { id: 'T', label: 'Time', order: 0, type: 'number' },
            { id: 'U', label: 'u', order: 1, type: 'formula', expression: 'M_T * SUMMARY_K3' },
          ],
        },
      ],
      summaryFields: [{ id: 'K3', label: 'K3', type: 'number', expression: 'RSTD_SW_K3 * 2' }],
      reportBlocks: [],
    });
    expect(verifyTemplate(withRow).map((issue) => issue.message)).toEqual([]);
    expect(evaluateMockup(withRow, [{ M_T: 5 }], envOf(PICKED)).rows[0].M_U.value).toBe(5 * (0.01 * 2));
  });
});

// ── e. View calculation ─────────────────────────────────────────────────────

describe('e. View calculation', () => {
  it('a read constant is a record-level value named "Stopwatch K1"', () => {
    const trace = traceRecord({ template: speedTemplate(), rows: [{ M_T: 10 }], env: envOf(PICKED) });
    const node = trace.rows[0].M_CAL;
    expect(node.value).toBe(10 * 0.0000018);
    const leaf = (node as any).inputs.find((input: any) => input.label === 'RSTD_SW_K1');
    expect(leaf.provenance).toBe('record-scalar');
    expect(leaf.name).toBe('Stopwatch K1');
    expect(leaf.value).toBe(0.0000018);
  });

  it('a failed leaf is classified as a record-level value', () => {
    const node = traceExpression('RSTD_SW_K1 * 2', rowContext(envOf(NOT_PICKED)), {}, 'X');
    const leaf = (node as any).inputs[0];
    expect(leaf.label).toBe('RSTD_SW_K1');
    expect(leaf.provenance).toBe('record-scalar');
    expect(leaf.error.kind).toBe('awaiting-input');
  });

  it('not picked: the cell waits for "Stopwatch", once, however many K\'s it reads', () => {
    const template = speedTemplate({
      sections: [
        {
          id: 'M',
          label: 'M',
          order: 0,
          columns: [
            { id: 'T', label: 'Time', order: 0, type: 'number' },
            { id: 'CAL', label: 'u', order: 1, type: 'formula', expression: 'M_T * RSTD_SW_K1 + RSTD_SW_K2' },
          ],
        },
      ],
    });
    const trace = traceRecord({ template, rows: [{ M_T: 10 }], env: envOf(NOT_PICKED) });
    expect(trace.rows[0].M_CAL.rootCause).toEqual({ kind: 'waiting', waitingFor: ['Stopwatch'], errors: [] });
    expect(trace.summary.RES.rootCause!.waitingFor).toEqual(['Stopwatch']);
  });

  it('a missing constant is an error naming the device, not a missing input', () => {
    const env = envOf({ declared: NOT_PICKED.declared, picks: { SW: { equipmentId: SW_ID, constants: { k1: 1 } } } });
    const trace = traceRecord({ template: speedTemplate(), rows: [{ M_T: 10 }], env });
    expect(trace.rows[0].M_DRF.rootCause!.kind).toBe('error');
    expect(trace.rows[0].M_DRF.rootCause!.errors[0].message).toBe('Stopwatch CAL-ELC-001 has no constant K2.');
  });
});

// ── f. Commit and draft preview ─────────────────────────────────────────────

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Speed Job',
      customerName: 'Acme Labs',
      startDate: '2026-01-01',
      assignedStaff: 'Tech One',
      equipment: [
        {
          id: ITEM_ID,
          name: 'Universal Testing Machine',
          serialNumber: 'SN-1',
          resolution: '0.01',
          unit: 'mm/min',
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          equipmentTypeId: EQTYPE_ID,
        },
      ],
    },
    version: 0,
  });
}

function seedStopwatch(constants: Record<string, number>) {
  store().set(`equipmentControl/${SW_ID}`, {
    data: { name: 'Digital stopwatch', category: 'ELC', serialNumber: 'ELC-SN-1', status: 'active', nextCalibrationDate: '2099-01-01' },
    version: 0,
  });
  Object.entries(constants).forEach(([key, value], i) => {
    store().set(`equipmentControl/${SW_ID}/constants/${key}`, {
      data: { key, value, createdAt: new Date(2026, 0, 1, 0, 0, i) },
      version: 0,
    });
  });
}

async function setupDraft(pick?: string): Promise<string> {
  seedJob();
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = speedTemplate();
  const templateId = await recorderTemplateService.createTemplate({ ...input, equipmentTypeId: EQTYPE_ID } as any);
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ M_T: 10 }],
    environment: [],
    recordInputs: { ENV: false },
    ...(pick !== undefined ? { recordStandardIds: { SW: pick } } : {}),
  });
  return recordId;
}

async function commitIssues(recordId: string): Promise<string[]> {
  const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
  expect(error).toBeInstanceOf(RecordNotCommittableError);
  return (error as RecordNotCommittableError).issues;
}

describe('f. commit and draft preview', () => {
  it('commit computes from the frozen snapshot and stores the values', async () => {
    seedStopwatch(SW_CONSTANTS);
    const recordId = await setupDraft(SW_ID);
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const stored = store().get(`records/${recordId}`)!.data;
    expect(stored.status).toBe('committed');
    expect(stored.rows[0].M_CAL).toBe(10 * 0.0000018);
    expect(stored.rows[0].M_DRF).toBe(0.00336 / 2);
    expect(stored.summary.RES).toBe(0.01 * 3);
    expect(stored.reportText.TX).toBe('Res 0.01');
  });

  it('a constant edited after commit does not change the committed values, stored or re-evaluated', async () => {
    seedStopwatch(SW_CONSTANTS);
    const recordId = await setupDraft(SW_ID);
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    store().get(`equipmentControl/${SW_ID}/constants/k1`)!.data.value = 99;

    const record = (await calibrationRecordService.getRecordById(recordId))!;
    expect(record.rows[0].M_CAL).toBe(10 * 0.0000018);
    // The record page re-evaluates a committed record — from its snapshots.
    const template = speedTemplate();
    const recalc = recalculateRecord(
      template,
      record.rows as RecordRow[],
      [],
      {},
      null,
      {},
      undefined,
      undefined,
      recordStandardEnvFromSnapshots(template, record.recordStandardSnapshots),
    );
    expect(recalc.rowResults[0].M_CAL.value).toBe(10 * 0.0000018);
  });

  it('a constant the formulas read but the device lacks refuses the commit', async () => {
    seedStopwatch({ k1: 0.0000018, k2: 0.00336 });
    const recordId = await setupDraft(SW_ID);
    expect(await commitIssues(recordId)).toEqual(['Summary SUMMARY_RES: Stopwatch CAL-ELC-001 has no constant K3.']);
    expect(store().get(`records/${recordId}`)!.data.status).toBe('draft');
  });

  it('a device with no constants (or a failed read) refuses: every K read is missing, never 0', async () => {
    seedStopwatch({});
    const recordId = await setupDraft(SW_ID);
    expect(await commitIssues(recordId)).toEqual([
      'Row 1, M_CAL: Stopwatch CAL-ELC-001 has no constant K1.',
      'Row 1, M_DRF: Stopwatch CAL-ELC-001 has no constant K2.',
      'Summary SUMMARY_RES: Stopwatch CAL-ELC-001 has no constant K3.',
    ]);
  });

  it('no pick: the 67A refusal, and each cell waits for the stopwatch', async () => {
    const recordId = await setupDraft();
    expect(await commitIssues(recordId)).toEqual([
      'Select the Stopwatch before committing.',
      'Row 1, M_CAL: No Stopwatch has been selected for this record yet, so RSTD_SW_K1 has no value.',
      'Row 1, M_DRF: No Stopwatch has been selected for this record yet, so RSTD_SW_K2 has no value.',
      'Summary SUMMARY_RES: No Stopwatch has been selected for this record yet, so RSTD_SW_K3 has no value.',
    ]);
  });

  it('the draft preview evaluates with the snapshot evaluateForCommit takes', async () => {
    seedStopwatch(SW_CONSTANTS);
    const recordId = await setupDraft(SW_ID);
    const preview = await calibrationRecordService.buildDraftPreview((await calibrationRecordService.getRecordById(recordId))!);
    expect(preview.issues).toEqual([]);
    const frozen = preview.record.recordStandardSnapshots!.SW.constants;
    expect(frozen).toEqual(SW_CONSTANTS);
    expect(preview.record.rows[0].M_CAL).toBe(10 * frozen.k1);
    expect(preview.record.summary.RES).toBe(frozen.k3 * 3);
    expect(preview.record.reportText!.TX).toBe('Res 0.01');
  });
});

// ── g. Force and Displacement unchanged ─────────────────────────────────────

/** A number for every typed number column, so each formula has inputs to compute from. */
function sampleRows(template: RecorderTemplate): RecordRow[] {
  return [1, 2, 3].map((seed) => {
    const row: RecordRow = {};
    for (const section of template.sections) {
      for (const column of section.columns) {
        if (column.type === 'number') row[`${section.id}_${column.id}`] = seed * 10 + column.order;
      }
    }
    return row;
  });
}

describe('g. Force and Displacement: identical with the new path absent vs present-but-undeclared', () => {
  const fixtures: Array<[string, RecorderTemplate]> = [
    ['Force (forceIso7500Template)', FORCE_TEMPLATE],
    ['Force Rev.3 (forceIso7500Rev3Template)', FORCE_REV3_TEMPLATE],
    ['Displacement (crossheadE2309Template)', CROSSHEAD_TEMPLATE],
    ['Displacement Rev.2 (crossheadE2309Rev2Template)', CROSSHEAD_REV2_TEMPLATE],
  ];

  for (const [name, fixture] of fixtures) {
    it(`${name}: env map keys and every computed value are identical`, () => {
      expect(declaredRecordStandards(fixture)).toBeUndefined();
      const undeclared = recordStandardEnvFromSnapshots(fixture, undefined);
      expect(undeclared).toBeUndefined();
      expect(recordStandardEnvKey(undeclared)).toBe('');

      const environment = [1, 2, 3, 4, 5, 6].map((roundIndex) => ({ roundIndex, temperatureC: 20 + roundIndex / 10 }));
      const uuc = { uucResolution: '0.01', uucUnit: 'kN' };
      const rec = { checkboxIds: (fixture.recordInputs ?? []).filter((f) => f.type === 'checkbox').map((f) => f.id), values: {} };
      const directionIds = (fixture.directions ?? []).map((d) => d.id);
      const directions = directionIds.length > 0 ? directionIds : [null];
      for (const current of directions) {
        const direction = current
          ? {
              directionIds,
              current,
              inputs: { ids: (fixture.directionInputs ?? []).map((i) => i.id), values: { Z1: '0', Z2: '0.1', Z3: '-0.1' } },
            }
          : undefined;
        const before = environmentToEnvMap(environment, 'kN', uuc, rec, direction);
        for (const present of [undefined, { declared: [] }, { declared: [], picks: { SW: { equipmentId: SW_ID, constants: SW_CONSTANTS } } }]) {
          const after = environmentToEnvMap(environment, 'kN', uuc, rec, direction, present);
          expect(Object.keys(after)).toEqual(Object.keys(before));
          expect(after).toEqual(before);
          expect(evaluateMockup(fixture, sampleRows(fixture), after)).toEqual(evaluateMockup(fixture, sampleRows(fixture), before));
        }
        const recalcBefore = recalculateRecord(fixture, sampleRows(fixture), environment, {}, 'kN', uuc, rec, direction);
        const recalcAfter = recalculateRecord(fixture, sampleRows(fixture), environment, {}, 'kN', uuc, rec, direction, { declared: [] });
        expect(recalcAfter).toEqual(recalcBefore);
      }
    });

    it(`${name}: Verify issues unchanged (none), and no RSTD_ name in its formulas`, () => {
      expect(verifyTemplate(fixture)).toEqual([]);
      expect(verifyTemplate({ ...fixture, recordStandards: [] })).toEqual([]);
      expect(JSON.stringify(fixture)).not.toContain('RSTD_');
    });
  }
});

// ── h. The record page's red line (referenceStandardOptions helpers) ────────

describe('h. collectRecordStandardConstantIndices / findMissingRecordStandardConstants', () => {
  const everyPlace = speedTemplate({
    sections: [
      {
        id: 'M',
        label: 'M',
        order: 0,
        columns: [
          { id: 'T', label: 'Time', order: 0, type: 'number' },
          { id: 'A', label: 'A', order: 1, type: 'formula', expression: 'RSTD_SW_K1 + LEN("RSTD_SW_K9")' },
        ],
      },
    ],
    summaryFields: [{ id: 'S', label: 'S', type: 'number', expression: 'RSTD_SW_K2', warning: 'Over {RSTD_SW_K5}' }],
    reportBlocks: [
      {
        id: 'BUD',
        label: 'Budget',
        order: 0,
        kind: 'table',
        defaultRowCount: 1,
        columns: [{ id: 'V', label: 'V', order: 0, type: 'formula', expression: 'RSTD_SW_K3 + RSTD_OT_K7' }],
      },
      { id: 'TX', label: 'Text', order: 1, kind: 'text', columns: [], defaultRowCount: 0, text: '{RSTD_SW_K4}' },
    ],
  });

  it('columns, summary fields and warnings, block formulas and text — this id only, never from a string', () => {
    expect(collectRecordStandardConstantIndices(everyPlace, 'SW')).toEqual([1, 2, 3, 4, 5]);
    expect(collectRecordStandardConstantIndices(everyPlace, 'OT')).toEqual([7]);
    expect(collectRecordStandardConstantIndices(FORCE_TEMPLATE, 'SW')).toEqual([]);
  });

  it('names what the device lacks; also when it has nothing; null when complete', () => {
    expect(findMissingRecordStandardConstants(speedTemplate(), 'SW', SW_ID, SW_CONSTANTS)).toBeNull();
    expect(findMissingRecordStandardConstants(speedTemplate(), 'SW', SW_ID, { k1: 1, k2: 2 })).toBe(
      "CAL-ELC-001 has no constant K3. Add it on the equipment's Constants tab.",
    );
    expect(findMissingRecordStandardConstants(speedTemplate(), 'SW', SW_ID, {})).toBe(
      "CAL-ELC-001 has no constants K1, K2, K3. Add them on the equipment's Constants tab.",
    );
    expect(findMissingRecordStandardConstants(FORCE_TEMPLATE, 'SW', SW_ID, {})).toBeNull();
  });
});
