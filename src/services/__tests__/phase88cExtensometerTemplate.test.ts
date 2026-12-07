/**
 * phase88cExtensometerTemplate.test.ts
 *
 * Phase 88C Task 3: the "Extensometer ISO 9513" template
 * (fixtures/extensometerIso9513Template.ts), run through the real calculator
 * (recalculateRecord, once per range = direction, number record inputs via
 * withRecordNumberInputs, direction inputs DIR_IN_*, the gauge-length
 * instrument as the 9th argument) on job SCS-CAL-26026, matches
 * docs/EXTENSOMETER_ISO9513_SPEC.md Rev 3 §6.
 *   a. verifyTemplate gives no issues; shape (73 columns, 14 direction inputs,
 *      3 ranges, 18 rounds, record standards, INS1-8, the 6 number inputs)
 *   b. Range 1, the 8 §6 rows: every value within half a unit of its printed
 *      last digit; ν_eff truncated; Reported U; classes; the summary
 *   c. the other two resolution routes give the same values
 *   d. the same data as Range 2 only and as Range 3 only (Decreasing)
 *   e. gauge length: specimen-defined, "Le used" matching no set (P6), set 2
 *      worse, the caliper
 *   f. classes on a synthetic row
 *   g. the warnings
 *   h. buildTemplateDocument
 *   i. the owner check (RESULT Task 4 step 5): the 50 and 700 mm rows
 */

import { describe, it, expect } from 'vitest';
import type { RecordRow, RoundEnvironment } from '../../types';
import type { StandardsById } from '../recorderTemplateMockup';
import { withRecordNumberInputs, type RecordStandardEnv } from '../recordEnvironment';
import { recalculateRecord } from '../recordRecalculation';
import { makeStandardKey } from '../referenceStandardVariables';
import {
  directionIds,
  directionInputIds,
  recordCheckboxIds,
  recordNumberInputIds,
  verifyTemplate,
} from '../recorderTemplateValidation';
import { buildTemplateDocument } from '../../../scripts/importRecorderTemplate';
import { EXTENSOMETER_TEMPLATE } from './fixtures/extensometerIso9513Template';

const T = EXTENSOMETER_TEMPLATE;

// ── Inputs ──────────────────────────────────────────────────────────────────

const DMN_001 = makeStandardKey('CAL-DMN-001', 'mm');

/** Spec §2 / X19: CAL-DMN-001's K1-K4 and the new K5 alpha, K6 T_std, K7 res_std. */
const DMN_001_CONSTANTS = { k1: 0.0034, k2: 0.01, k3: 0.031, k4: 0.062, k5: 0.0023, k6: 21.2, k7: 0.01 };

const STANDARDS: StandardsById = {
  [DMN_001]: { coefficients: [0, 1], outputUnit: 'mm', constants: DMN_001_CONSTANTS },
};

const GL_DECLARED = [{ id: 'GL', label: 'Gauge-length instrument' }];
/** The gauge-length instrument = CAL-DMN-001 (X5), the same constants. */
const GL_DMN: RecordStandardEnv = {
  declared: GL_DECLARED,
  picks: { GL: { equipmentId: 'CAL-DMN-001', constants: DMN_001_CONSTANTS } },
};
/** X17: the caliper, K1 = U (k = 2) 0.0063 mm, K2 = 0. */
const GL_CALIPER: RecordStandardEnv = {
  declared: GL_DECLARED,
  picks: { GL: { equipmentId: 'CAL-DMN-CALIPER', constants: { k1: 0.0063, k2: 0 } } },
};

/** nominal, li run 1, lt run 1, li run 2, lt run 2, li run 3, lt run 3 (mm). */
type ExtInput = [number, number, number, number, number, number, number];

/** Spec §6 inputs, in the spec's order. */
const SPEC_INPUTS: ExtInput[] = [
  [50, 50.002, 49.9723, 49.995, 49.974, 49.995, 49.973],
  [100, 100.008, 99.9021, 99.993, 99.9, 99.997, 99.904],
  [200, 200.008, 199.90516, 199.98, 199.903, 199.992, 199.909],
  [300, 300.026, 299.846, 299.976, 299.846, 299.999, 299.847],
  [400, 400.064, 399.79732, 400.007, 399.799, 400.015, 399.789],
  [500, 499.997, 499.79462, 499.94, 499.809, 499.941, 499.799],
  [600, 599.952, 599.736, 599.912, 599.754, 599.91, 599.762],
  [700, 699.973, 699.68942, 699.944, 699.705, 699.952, 699.73],
];

const specRows = (...nominals: number[]): ExtInput[] =>
  nominals.map((n) => SPEC_INPUTS.find((input) => input[0] === n)!);

/**
 * Spec §6 table, as printed. Column → template id: q1-q3 Q1-Q3, q̄ QAVG, u_b UB,
 * u_cal UCAL, u_std USTDC, u_q UQ, k K, U % UP. ν_eff is compared with TRUNC(NU),
 * Printed U with REPU (1e-9), classes exactly. QBP = the planner's largest |qb| (µm).
 */
const SPEC_TABLE = (
  [
    [50, '0.0594', '0.0420', '0.0440', '0.0485', '0.00550', '0.03602', '0.03650', '0.03871', 4216, '2.00', '0.0774', 0.078, '29.70'],
    [100, '0.1060', '0.0931', '0.0931', '0.0974', '0.00430', '0.03600', '0.03648', '0.03854', 8950, '2.00', '0.0771', 0.078, '105.90'],
    [200, '0.0514', '0.0385', '0.0415', '0.0438', '0.00391', '0.03600', '0.03648', '0.03850', 11483, '2.00', '0.0770', 0.078, '102.84'],
    [300, '0.0600', '0.0434', '0.0507', '0.0514', '0.00483', '0.03600', '0.03648', '0.03860', 6417, '2.00', '0.0772', 0.078, '180.00'],
    [400, '0.0667', '0.0520', '0.0565', '0.0584', '0.00434', '0.03600', '0.03648', '0.03854', 8741, '2.00', '0.0771', 0.078, '266.68'],
    [500, '0.0405', '0.0262', '0.0284', '0.0317', '0.00444', '0.03600', '0.03648', '0.03856', 8209, '2.00', '0.0771', 0.078, '202.38'],
    [600, '0.0360', '0.0263', '0.0247', '0.0290', '0.00353', '0.03600', '0.03648', '0.03846', 14304, '2.00', '0.0769', 0.077, '216.00'],
    [700, '0.0405', '0.0342', '0.0317', '0.0355', '0.00262', '0.03600', '0.03648', '0.03839', 22014, '2.00', '0.0768', 0.077, '283.58'],
  ] as const
).map(([NOM, Q1, Q2, Q3, QAVG, UB, UCAL, USTDC, UQ, NU, K, UP, REPU, QBP]) => ({
  NOM,
  printed: { Q1, Q2, Q3, QAVG, UB, UCAL, USTDC, UQ, K, UP, QBP } as Record<string, string>,
  NU,
  REPU,
}));

/**
 * TRUNC(ν_eff) per row. Spec §6's ν_eff column is the truncation on 7 rows
 * (e.g. 50 mm 4216.53 → 4216, 300 mm 6417.73 → 6417) but at 400 mm it is
 * ROUNDED: ν_eff = 8740.99787 (the app, and an independent Python recompute),
 * printed 8741, truncated 8740 (TINV truncates it itself; k is unchanged at
 * its printed digits). Reported to the planner in PHASE_88C_RESULT.
 */
const TRUNCATED_NU = [4216, 8950, 11483, 6417, 8740, 8209, 14304, 22014];

/**
 * Spec §6 "Common" values (the same on every row), as printed, plus R and the
 * gauge-length class code. UL: the spec's 0.0075977 is RSS of the ROUNDED
 * components 0.006744 and 0.003499 (= 0.00759767); RSS of the unrounded
 * u_GL,cal 0.00674425 and u_GL,rep 0.00349875 is 0.00759777, i.e. 0.0075978 at
 * the spec's 7 dp (spec §3: no intermediate rounding). Checked here to 0.0075978,
 * within one unit of the 7th decimal of the spec's figure, and equal to
 * RSS(UGLC, UGLR) exactly. Reported to the planner in PHASE_88C_RESULT.
 */
const COMMON_PRINTED: Record<string, string> = {
  UA: '0.0012615',
  UBS: '0.0057735',
  UAL: '0.0088405',
  UL: '0.0075978',
  UGLC: '0.006744',
  UGLR: '0.003499',
  QL1: '0.8267',
};

const rowsOf = (inputs: ExtInput[], standard = DMN_001): RecordRow[] =>
  inputs.map(([NOM, LI1, LT1, LI2, LT2, LI3, LT3]) => ({
    M_NOM: NOM,
    M_STD: standard,
    M_LI1: LI1,
    M_LT1: LT1,
    M_LI2: LI2,
    M_LT2: LT2,
    M_LI3: LI3,
    M_LT3: LT3,
  }));

/** Spec §6: run 1 start / end, run 2 start / end, run 3 start / end (°C). */
const BASE_TEMPERATURES = [21.7, 22.4, 22.0, 22.3, 22.4, 22.1];

type Range = 'R1' | 'R2' | 'R3';

/** The range's six rounds only: 1-6 for Range 1, 7-12 for Range 2, 13-18 for Range 3 (unticked ranges' rounds absent). */
function roundsOf(range: Range, temperatures: number[]): RoundEnvironment[] {
  const first = (Number(range.slice(1)) - 1) * 6 + 1;
  return temperatures.map((temperatureC, i) => ({ roundIndex: first + i, temperatureC }));
}

/** "Base inputs": INS1-8 ticked, Range 1 only, digital resolution with last digit 0.001 mm. */
const BASE_RECORD: Record<string, boolean | string> = {
  INS1: true,
  INS2: true,
  INS3: true,
  INS4: true,
  INS5: true,
  INS6: true,
  INS7: true,
  INS8: true,
  R1: true,
  LMAX: '0',
  LMIN: '0',
  LD: '0.001',
  AB: '0',
  AA: '0',
  AI: '0',
};

/** Range inputs: Le used 25, r from the record head, gauge-length set 1 = 25 mm with the spec's readings. */
const BASE_DIRECTION: Record<string, string> = {
  LEU: '25',
  RU: '0',
  LE1: '25',
  G1A: '25.208',
  G1B: '25.207',
  G1C: '25.205',
  LE2: '0',
  G2A: '0',
  G2B: '0',
  G2C: '0',
  LE3: '0',
  G3A: '0',
  G3B: '0',
  G3C: '0',
};

interface Case {
  rows?: ExtInput[];
  range?: Range;
  record?: Record<string, boolean | string>;
  direction?: Record<string, string>;
  temperatures?: number[];
  gl?: RecordStandardEnv;
}

function recalc(c: Case = {}) {
  const range = c.range ?? 'R1';
  return recalculateRecord(
    T,
    rowsOf(c.rows ?? SPEC_INPUTS),
    roundsOf(range, c.temperatures ?? BASE_TEMPERATURES),
    STANDARDS,
    null,
    { uucResolution: '0.001', uucUnit: 'mm' },
    withRecordNumberInputs(
      { checkboxIds: recordCheckboxIds(T), values: { ...BASE_RECORD, ...c.record } },
      recordNumberInputIds(T),
    ),
    {
      directionIds: directionIds(T),
      current: range,
      inputs: { ids: directionInputIds(T), values: { ...BASE_DIRECTION, ...c.direction } },
    },
    c.gl ?? GL_DMN,
  );
}

// ── Comparison ──────────────────────────────────────────────────────────────

/** Every awaiting-input or invalid-computation cell and summary field, as readable lines. */
function errorsOf(result: ReturnType<typeof recalc>): string[] {
  const lines: string[] = [];
  result.rowResults.forEach((cells, i) => {
    for (const [key, cell] of Object.entries(cells)) {
      if (cell.error) lines.push(`row ${i} ${key}: ${cell.error.kind}: ${cell.error.message}`);
    }
  });
  for (const [id, cell] of Object.entries(result.summary)) {
    if (cell.error) lines.push(`SUMMARY_${id}: ${cell.error.kind}: ${cell.error.message}`);
  }
  return lines;
}

/** null when `actual` is within half a unit of the printed value's last digit; otherwise why not. */
function offPrinted(actual: unknown, printed: string): string | null {
  if (typeof actual !== 'number') return `app ${JSON.stringify(actual)}, spec ${printed}`;
  const decimals = printed.split('.')[1]?.length ?? 0;
  const halfUnit = 0.5 * 10 ** -decimals;
  const diff = Math.abs(actual - Number(printed));
  return diff <= halfUnit + 1e-12 ? null : `app ${actual}, spec ${printed} (off by ${diff.toExponential(3)}, allowed ${halfUnit})`;
}

const value = (result: ReturnType<typeof recalc>, row: number, key: string) => result.rowResults[row][`M_${key}`]?.value;

const summaryValues = (result: ReturnType<typeof recalc>) =>
  Object.fromEntries(Object.entries(result.summary).map(([id, cell]) => [id, cell.value]));

/** Task 2's section M, in order: 8 typed columns, then 65 formula columns. */
const COLUMN_IDS = [
  'NOM', 'STD', 'LI1', 'LT1', 'LI2', 'LT2', 'LI3', 'LT3',
  'Q1', 'Q2', 'Q3', 'QB1', 'QB2', 'QB3', 'QAVG', 'DQ', 'QBP', 'LIAVG', 'X', 'RREC', 'R', 'ARES', 'USTD', 'BSTD', 'EB',
  'CB1', 'CB2', 'CB3', 'CR', 'CA', 'CP', 'CPT', 'CAT',
  'GM1', 'GM2', 'GM3', 'QL1', 'QL2', 'QL3', 'CG1', 'CG2', 'CG3', 'CG', 'LEM', 'LES', 'UGLC', 'UGLR', 'UL',
  'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'TAVG', 'TMAX', 'TMIN', 'TW',
  'UB', 'UCAL', 'UA', 'UBS', 'UD', 'URS', 'USTDC', 'UR', 'UAL', 'UQ', 'NU', 'K', 'UP', 'UUM', 'REPU',
];

const DIRECTION_INPUT_IDS = ['LEU', 'RU', 'LE1', 'G1A', 'G1B', 'G1C', 'LE2', 'G2A', 'G2B', 'G2C', 'LE3', 'G3A', 'G3B', 'G3C'];

const RECORD_INPUT_IDS = [
  'INS1', 'INS2', 'INS3', 'INS4', 'INS5', 'INS6', 'INS7', 'INS8',
  'R1', 'R2', 'R3', 'R1DEC', 'R2DEC', 'R3DEC', 'NC', 'GLVAR', 'SPEC', 'INDIR', 'ANALOG', 'ASLEFT',
  'LMAX', 'LMIN', 'LD', 'AB', 'AA', 'AI',
];

const NUMBER_INPUT_IDS = ['LMAX', 'LMIN', 'LD', 'AB', 'AA', 'AI'];

/** UTF-16 length of the Thai half of INS1..INS8 (decoded from the prompt's text, Task 2). */
const INS_THAI_LENGTHS = [66, 66, 53, 43, 67, 106, 56, 61];

/** Any character of the Thai block U+0E00-U+0E7F (built with fromCharCode so no tool can change it). */
const THAI_LETTER = new RegExp(`[${String.fromCharCode(0x0e00)}-${String.fromCharCode(0x0e7f)}]`);

// ── a. Verify and shape ─────────────────────────────────────────────────────

describe('a. Extensometer ISO 9513 template — Verify and shape', () => {
  it('verifyTemplate gives no issues', () => {
    expect(verifyTemplate(T)).toEqual([]);
  });

  it('73 section-M columns in Task 2 order, no numberFormat, no report blocks', () => {
    const columns = T.sections[0].columns;
    expect(T.sections.map((section) => section.id)).toEqual(['M']);
    expect(columns).toHaveLength(73);
    expect(columns.map((column) => column.id)).toEqual(COLUMN_IDS);
    expect(columns.map((column) => column.order)).toEqual(COLUMN_IDS.map((_, i) => i));
    expect(columns.filter((column) => column.type !== 'formula').map((column) => [column.id, column.type])).toEqual([
      ['NOM', 'number'], ['STD', 'standard'], ['LI1', 'number'], ['LT1', 'number'],
      ['LI2', 'number'], ['LT2', 'number'], ['LI3', 'number'], ['LT3', 'number'],
    ]);
    expect(columns.filter((column) => 'numberFormat' in column)).toEqual([]);
    expect(T.reportBlocks ?? []).toEqual([]);
  });

  it('record inputs, 3 ranges, 14 direction inputs, 18 rounds, the gauge-length instrument, DMN per row', () => {
    expect(T.recordInputs!.map((input) => input.id)).toEqual(RECORD_INPUT_IDS);
    expect(T.directions).toEqual([
      { id: 'R1', label: 'Range 1', enabledBy: 'R1' },
      { id: 'R2', label: 'Range 2', enabledBy: 'R2' },
      { id: 'R3', label: 'Range 3', enabledBy: 'R3' },
    ]);
    expect(T.directionInputs!.map((input) => input.id)).toEqual(DIRECTION_INPUT_IDS);
    expect(T.roundCount).toBe(18);
    expect(T.environmentRounds).toHaveLength(18);
    expect(T.environmentRounds!.map((round) => round.requiredWhen)).toEqual([
      ...Array(6).fill(['R1']),
      ...Array(6).fill(['R2']),
      ...Array(6).fill(['R3']),
    ]);
    expect(T.recordStandards).toEqual([{ id: 'GL', label: 'Gauge-length instrument', categories: ['DMN'] }]);
    expect(T.standardCategories).toEqual(['DMN']);
  });

  it('INS1-INS8 are checkboxes that must be ticked, each "English / Thai"; the 6 resolution inputs are numbers', () => {
    const inputs = T.recordInputs!;
    const ins = inputs.filter((input) => /^INS\d$/.test(input.id));
    expect(ins.map((input) => [input.type, input.mustBeTicked])).toEqual(Array(8).fill(['checkbox', true]));
    ins.forEach((input, i) => {
      const thai = input.label.slice(input.label.lastIndexOf(' / ', input.label.search(THAI_LETTER)) + 3);
      expect(thai, input.id).toHaveLength(INS_THAI_LENGTHS[i]);
    });
    expect(inputs.filter((input) => input.mustBeTicked).map((input) => input.id)).toEqual(
      ['INS1', 'INS2', 'INS3', 'INS4', 'INS5', 'INS6', 'INS7', 'INS8'],
    );
    expect(inputs.filter((input) => input.type === 'number').map((input) => input.id)).toEqual(NUMBER_INPUT_IDS);
    expect(recordNumberInputIds(T)).toEqual(NUMBER_INPUT_IDS);
  });
});

// ── b. Range 1, spec §6 ─────────────────────────────────────────────────────

describe('b. Range 1 Increasing, SCS-CAL-26026 — every value equals spec §6', () => {
  const result = recalc();

  it('nothing is awaiting input or invalid', () => {
    expect(errorsOf(result)).toEqual([]);
  });

  it.each(SPEC_TABLE.map((row, i) => [row.NOM, i] as const))('%s mm: every §6 value', (_nom, i) => {
    const expected = SPEC_TABLE[i];
    const failures: string[] = [];
    for (const [key, printed] of Object.entries(expected.printed)) {
      const why = offPrinted(value(result, i, key), printed);
      if (why) failures.push(`${expected.NOM} ${key}: ${why}`);
    }
    const nu = value(result, i, 'NU');
    if (typeof nu !== 'number' || !(Math.abs(nu - expected.NU) < 1)) {
      failures.push(`${expected.NOM} NU: app ${nu}, not within 1 of the spec's ${expected.NU}`);
    }
    if (typeof nu !== 'number' || Math.trunc(nu) !== TRUNCATED_NU[i]) {
      failures.push(`${expected.NOM} TRUNC(NU): app ${nu}, expected ${TRUNCATED_NU[i]}`);
    }
    const repu = value(result, i, 'REPU');
    if (typeof repu !== 'number' || Math.abs(repu - expected.REPU) > 1e-9) {
      failures.push(`${expected.NOM} REPU: app ${repu}, spec ${expected.REPU}`);
    }
    for (const key of ['CPT', 'CAT']) {
      if (value(result, i, key) !== '0.2') failures.push(`${expected.NOM} ${key}: app ${value(result, i, key)}`);
    }
    expect(failures).toEqual([]);
  });

  it('the common values on every row: u_A, u_B, u_al, u_L, u_GL,cal, u_GL,rep, q_Le; CG 3; r 1 µm', () => {
    const failures: string[] = [];
    result.rowResults.forEach((_cells, i) => {
      for (const [key, printed] of Object.entries(COMMON_PRINTED)) {
        const why = offPrinted(value(result, i, key), printed);
        if (why) failures.push(`row ${i} ${key}: ${why}`);
      }
      const ul = value(result, i, 'UL') as number;
      if (!(Math.abs(ul - 0.0075977) <= 1e-7)) failures.push(`row ${i} UL: app ${ul}, more than 1e-7 from the spec's 0.0075977`);
      const rss = Math.hypot(value(result, i, 'UGLC') as number, value(result, i, 'UGLR') as number);
      if (Math.abs(ul - rss) > 1e-15) failures.push(`row ${i} UL: app ${ul}, RSS(UGLC, UGLR) ${rss}`);
      if (value(result, i, 'CG') !== 3) failures.push(`row ${i} CG: app ${value(result, i, 'CG')}`);
      if (value(result, i, 'R') !== 1) failures.push(`row ${i} R: app ${value(result, i, 'R')}`);
    });
    expect(failures).toEqual([]);
  });

  it('200 mm (lowest margin): k = TINV(0.0455, 11483) > 2, so U 0.0770041 % prints 0.078, not 0.077', () => {
    const i = SPEC_INPUTS.findIndex((input) => input[0] === 200);
    expect(value(result, i, 'K') as number).toBeGreaterThan(2.0002);
    expect(value(result, i, 'UP') as number).toBeGreaterThan(0.077);
    expect(value(result, i, 'REPU')).toBe(0.078);
  });

  it('summary: range class 1 (from the gauge length); only the "split this range" warning', () => {
    expect(summaryValues(result)).toEqual({ CLSN: 3, CLS: '1', W5: 0, W20: 0, WGAP: 0, W10: 1, WT: 0 });
    expect(Object.keys(result.warnings ?? {})).toEqual(['W10']);
    expect(result.warnings?.W10.text).toBe('largest / smallest nominal is more than 10: split this range (ISO 9513 8.3.3)');
  });
});

// ── c. Resolution routes ────────────────────────────────────────────────────

/** Row results without the record-head resolution column (RREC), which route (i) changes by design. */
const withoutRrec = (result: ReturnType<typeof recalc>) =>
  result.rowResults.map((cells) => Object.fromEntries(Object.entries(cells).filter(([key]) => key !== 'M_RREC')));

describe('c. the other resolution routes give the base values', () => {
  const base = recalc();

  it('(i) last digit 0.005 mm with the range override r = 1 µm: RREC 5, every other value as base', () => {
    const result = recalc({ record: { LD: '0.005' }, direction: { RU: '1' } });
    expect(errorsOf(result)).toEqual([]);
    expect(result.rowResults.map((cells) => cells.M_RREC.value)).toEqual(Array(8).fill(5));
    expect(withoutRrec(result)).toEqual(withoutRrec(base));
    expect(result.summary).toEqual(base.summary);
  });

  it('(ii) analog b 0.1 mm, a 1 mm, i 10 µm/div (last digit 0): every value as base', () => {
    const result = recalc({ record: { ANALOG: true, LD: '0', AB: '0.1', AA: '1', AI: '10' } });
    expect(errorsOf(result)).toEqual([]);
    expect(result.rowResults).toEqual(base.rowResults);
    expect(result.summary).toEqual(base.summary);
  });
});

// ── d. Range 2 and Range 3 ──────────────────────────────────────────────────

describe('d. the same data as Range 2 only and as Range 3 only (Decreasing)', () => {
  const base = recalc();

  it.each([
    ['R2', { R1: false, R2: true, R2DEC: true }],
    ['R3', { R1: false, R3: true, R3DEC: true }],
  ] as const)('%s: rows and summary equal Range 1', (range, record) => {
    const result = recalc({ range, record });
    expect(errorsOf(result)).toEqual([]);
    expect(result.rowResults).toEqual(base.rowResults);
    expect(result.summary).toEqual(base.summary);
  });
});

// ── e. Gauge length ─────────────────────────────────────────────────────────

describe('e. gauge length', () => {
  it('(i) specimen-defined, every Le input 0: u_GL,cal, u_GL,rep, u_L and CG all 0; range class 0.2', () => {
    const zeros = Object.fromEntries(DIRECTION_INPUT_IDS.filter((id) => id !== 'RU').map((id) => [id, '0']));
    const result = recalc({ record: { SPEC: true }, direction: zeros });
    expect(errorsOf(result)).toEqual([]);
    result.rowResults.forEach((cells, i) => {
      for (const key of ['UGLC', 'UGLR', 'UL', 'CG']) expect(cells[`M_${key}`].value, `row ${i} ${key}`).toBe(0);
    });
    expect(result.summary.CLSN).toEqual({ value: 1 });
    expect(result.summary.CLS).toEqual({ value: '0.2' });
  });

  it('(ii) "Le used" 30 matches no set (P6): LEM is an error on every row, never a value', () => {
    const result = recalc({ direction: { LEU: '30' } });
    expect(errorsOf(result)).not.toEqual([]);
    result.rowResults.forEach((cells, i) => {
      expect(cells.M_LEM.value, `row ${i}`).toBeNull();
      // invalid-computation: calibrationRecordService's direction commit loop
      // adds an issue for EVERY cell with an error (any kind), so commit is refused.
      expect(cells.M_LEM.error, `row ${i}`).toEqual({ kind: 'invalid-computation', message: 'Division by zero.' });
      expect(cells.M_REPU.error, `row ${i}`).toBeDefined();
    });
  });

  it('(iii) set 2 (Le 25.5, readings 25.9) is worse: QL2 1.5686 %, CG2 4, range class 2', () => {
    const result = recalc({ direction: { LE2: '25.5', G2A: '25.9', G2B: '25.9', G2C: '25.9' } });
    expect(errorsOf(result)).toEqual([]);
    expect(value(result, 0, 'QL2') as number).toBeCloseTo((25.9 - 25.5) / 25.5 * 100, 12);
    expect(offPrinted(value(result, 0, 'QL2'), '1.5686')).toBeNull();
    expect(value(result, 0, 'CG2')).toBe(4);
    expect(value(result, 0, 'CG')).toBe(4);
    expect(result.summary.CLS).toEqual({ value: '2' });
  });

  it('(iv) the caliper (K1 0.0063, K2 0): u_GL,cal 0.012497 %', () => {
    const result = recalc({ gl: GL_CALIPER });
    expect(errorsOf(result)).toEqual([]);
    result.rowResults.forEach((cells, i) => {
      expect(offPrinted(cells.M_UGLC.value, '0.012497'), `row ${i}`).toBeNull();
    });
  });
});

// ── f. Classes ──────────────────────────────────────────────────────────────

/** NOM 10, lt 10 every run, li the same every run. */
const synthetic = (li: number): ExtInput => [10, li, 10, li, 10, li, 10];

describe('f. classes (ISO 9513 Table 2 and Table B.1)', () => {
  it('li 10.03: bias class 0.5, apparatus class 1 → point class 1', () => {
    const result = recalc({ rows: [synthetic(10.03)] });
    expect(errorsOf(result)).toEqual([]);
    expect([value(result, 0, 'CB1'), value(result, 0, 'CA'), value(result, 0, 'CP')]).toEqual([2, 3, 3]);
    expect([value(result, 0, 'CPT'), value(result, 0, 'CAT')]).toEqual(['1', '1']);
  });

  it('li 10.25: out of class', () => {
    const result = recalc({ rows: [synthetic(10.25)] });
    expect(errorsOf(result)).toEqual([]);
    expect(value(result, 0, 'CPT')).toBe('Out of class');
  });
});

// ── g. Warnings ─────────────────────────────────────────────────────────────

describe('g. warnings (per range, never block)', () => {
  it('rows 50, 100, 700 only: fewer than 5 points, a gap > 1/3 of the width, ratio > 10', () => {
    const result = recalc({ rows: specRows(50, 100, 700) });
    expect(errorsOf(result)).toEqual([]);
    expect(summaryValues(result)).toMatchObject({ W5: 1, W20: 0, WGAP: 1, W10: 1, WT: 0 });
    expect(Object.keys(result.warnings ?? {}).sort()).toEqual(['W10', 'W5', 'WGAP']);
  });

  it('round 1 = 17.9 °C: temperature warning', () => {
    const result = recalc({ temperatures: [17.9, ...BASE_TEMPERATURES.slice(1)] });
    expect(errorsOf(result)).toEqual([]);
    expect(result.summary.WT).toEqual({ value: 1 });
    expect(result.warnings?.WT.text).toBe('temperature outside 18-28 deg C, or max - min more than 2 deg C');
  });

  it('rounds 21.0, 23.5, 22, 22, 22, 22: max - min 2.5 °C, temperature warning', () => {
    const result = recalc({ temperatures: [21.0, 23.5, 22, 22, 22, 22] });
    expect(errorsOf(result)).toEqual([]);
    expect(result.summary.WT).toEqual({ value: 1 });
  });
});

// ── h. buildTemplateDocument ────────────────────────────────────────────────

describe('h. buildTemplateDocument', () => {
  it('keeps the name, the 73 columns, the 18 rounds, the instrument, the 14 direction inputs and the number inputs', () => {
    const doc = buildTemplateDocument(T, 'eqt', 'uid', () => 'ts');
    expect(doc.name).toBe('Extensometer ISO 9513');
    expect(doc.sections[0].columns).toHaveLength(73);
    expect(doc.roundCount).toBe(18);
    expect(doc.environmentRounds).toHaveLength(18);
    expect(doc.recordStandards).toEqual([{ id: 'GL', label: 'Gauge-length instrument', categories: ['DMN'] }]);
    expect(doc.standardCategories).toEqual(['DMN']);
    expect(doc.directionInputs).toEqual(T.directionInputs);
    expect(doc.directionInputs).toHaveLength(14);
    expect(doc.recordInputs.filter((input: { type: string }) => input.type === 'number')).toEqual(
      T.recordInputs!.filter((input) => input.type === 'number'),
    );
    expect(doc.status).toBe('draft');
  });
});

// ── i. The owner check (RESULT Task 4 step 5) ───────────────────────────────

describe('i. owner check: Test Data, Range 1, the 50 and 700 mm rows only', () => {
  const result = recalc({ rows: specRows(50, 700) });

  it('Reported U 0.078 and 0.077, point class 0.2; range class 1; three warnings', () => {
    expect(errorsOf(result)).toEqual([]);
    expect(result.rowResults.map((cells) => [cells.M_CPT.value, cells.M_REPU.value])).toEqual([
      ['0.2', 0.078],
      ['0.2', 0.077],
    ]);
    expect(summaryValues(result)).toEqual({ CLSN: 3, CLS: '1', W5: 1, W20: 0, WGAP: 1, W10: 1, WT: 0 });
    expect(Object.keys(result.warnings ?? {}).sort()).toEqual(['W10', 'W5', 'WGAP']);
  });
});
