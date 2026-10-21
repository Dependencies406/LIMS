/**
 * phase49iForceTemplate.test.ts
 *
 * Phase 49I Task 1 (gate): the "Force ISO 7500-1" template
 * (fixtures/forceIso7500Template.ts), run through the real calculator
 * (recalculateRecord, once per direction) on the Excel sample job
 * (fixtures/forceIso7500Excel.ts), matches the fixed Force Excel.
 *   1. verifyTemplate gives no issues
 *   2. every key of every row's `excel` object, both directions
 *   3. the summary: FN, F0, F0CLSN, WORSTN, CLS, the DT column, LLV = 0.001 kN
 *      Numbers: relative difference <= 1e-9, or absolute <= 1e-12.
 *      Classes, CMC and REPU: exact. Excel null or "-": the app gives "-".
 *   4. REV unticked, Run 3′ blank: every row computes, F3R and V are "-",
 *      nothing is awaiting input
 *   5. the owner's check in docs/PHASE_49I_GUIDE_FORCE_TEMPLATE.md: Test Data,
 *      Tension, the 2 kN and 50 kN rows only (owner ruling 2026-10-11: one row
 *      alone gives FN = 2, so the 50 kN row is typed too). The values and the
 *      on-screen text the guide lists come from here.
 */

import { describe, it, expect } from 'vitest';
import type { RecordRow, RoundEnvironment } from '../../types';
import { evaluateMockup, type MockupCellResult, type StandardsById } from '../recorderTemplateMockup';
import { formatColumnValueForDisplay } from '../recordingGridDocument';
import { recalculateRecord } from '../recordRecalculation';
import { requiredRoundIndexes } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import {
  directionIds,
  directionInputIds,
  findMissingConversionFactorWarnings,
  recordCheckboxIds,
  verifyTemplate,
} from '../recorderTemplateValidation';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_COLUMNS, FORCE_TEMPLATE } from './fixtures/forceIso7500Template';

type DirectionName = keyof typeof EXCEL.directions;
const DIRECTION_ID: Record<DirectionName, string> = { Tension: 'T', Compression: 'C' };
const DIRECTION_NAMES = Object.keys(EXCEL.directions) as DirectionName[];

/** Compared exactly, never with a tolerance. */
const EXACT_ROW_KEYS = new Set(['CLS', 'CMC', 'REPU']);
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

// ── Inputs built from the Excel fixture ─────────────────────────────────────

/** `CAL-FRC-003::tensile-2-20-kn` for "CAL-FRC-003 - Tensile 2-20 kN": one device per equipmentId, one equation per range. */
function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  const equationId = standard.equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return makeStandardKey(standard.equipmentId, equationId);
}

const STANDARDS: StandardsById = Object.fromEntries(
  Object.entries(EXCEL.standards).map(([name, s]) => [
    standardKey(name),
    {
      coefficients: [s.C0, s.C1, s.C2, s.C3],
      outputUnit: s.outputUnit,
      constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 },
    },
  ]),
);

function rowsOf(direction: DirectionName, { withRun3Prime = true } = {}): RecordRow[] {
  return EXCEL.directions[direction].rows.map(({ input }) => {
    const row: RecordRow = { M_STD: standardKey(input.STD) };
    for (const key of TYPED_KEYS) {
      const value = input[key];
      row[`M_${key}`] = !withRun3Prime && (key === 'U3R' || key === 'S3R') ? null : value;
    }
    return row;
  });
}

/** R1..R8 = Tension, R9..R16 = Compression; each: Run 1 start, Run 1 end, Run 2 start, …, Run 3′ end. */
function environment({ withRun3Prime = true } = {}): RoundEnvironment[] {
  const rounds: RoundEnvironment[] = [];
  DIRECTION_NAMES.forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      if (!withRun3Prime && run === 3) continue;
      const roundIndex = d * 8 + run * 2 + 1;
      rounds.push({ roundIndex, temperatureC: start[run] });
      rounds.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  return rounds;
}

function ticks({ rev }: { rev: boolean }): Record<string, boolean> {
  const values: Record<string, boolean> = {};
  for (const id of recordCheckboxIds(FORCE_TEMPLATE)) values[id] = true;
  values.REV = rev;
  return values;
}

function recalc(direction: DirectionName, { rev = true } = {}) {
  const zeros = EXCEL.directions[direction].residualZero;
  return recalculateRecord(
    FORCE_TEMPLATE,
    rowsOf(direction, { withRun3Prime: rev }),
    environment({ withRun3Prime: rev }),
    STANDARDS,
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: recordCheckboxIds(FORCE_TEMPLATE), values: ticks({ rev }) },
    {
      directionIds: directionIds(FORCE_TEMPLATE),
      current: DIRECTION_ID[direction],
      inputs: {
        ids: directionInputIds(FORCE_TEMPLATE),
        values: { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) },
      },
    },
  );
}

// ── Comparison ──────────────────────────────────────────────────────────────

const REL_TOL = 1e-9;
const ABS_TOL = 1e-12;

/** null when the cell matches; otherwise why not, with both values. */
function mismatch(actual: MockupCellResult | undefined, expected: unknown, exact: boolean): string | null {
  if (!actual) return `no result (expected ${JSON.stringify(expected)})`;
  if (actual.error) return `${actual.error.kind}: ${actual.error.message} (expected ${JSON.stringify(expected)})`;
  if (expected === null || expected === '-') {
    return actual.value === '-' ? null : `app ${JSON.stringify(actual.value)}, Excel dash (expected "-")`;
  }
  if (typeof expected !== 'number' || typeof actual.value !== 'number') {
    return `app ${JSON.stringify(actual.value)}, Excel ${JSON.stringify(expected)}`;
  }
  if (exact) return actual.value === expected ? null : `app ${actual.value}, Excel ${expected} (exact)`;
  const diff = Math.abs(actual.value - expected);
  if (diff <= ABS_TOL || diff <= REL_TOL * Math.abs(expected)) return null;
  return `app ${actual.value}, Excel ${expected}, relative difference ${(diff / Math.abs(expected)).toExponential(3)}`;
}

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

// ── 1. Verify ───────────────────────────────────────────────────────────────

describe('Force ISO 7500-1 template — Verify', () => {
  it('verifyTemplate gives no issues', () => {
    expect(verifyTemplate(FORCE_TEMPLATE)).toEqual([]);
  });

  it('no "missing conversion factor" warning (F1..F3R multiply by STD_TO_N and divide by REPORT_TO_N)', () => {
    expect(findMissingConversionFactorWarnings(FORCE_TEMPLATE)).toEqual([]);
  });

  it('Run 3′ rounds need BOTH their direction box and REV (several ids = all must be ticked)', () => {
    const all = Array.from({ length: 16 }, (_, i) => i + 1);
    expect(requiredRoundIndexes(FORCE_TEMPLATE, ticks({ rev: true }))).toEqual(all);
    expect(requiredRoundIndexes(FORCE_TEMPLATE, ticks({ rev: false }))).toEqual(
      all.filter((n) => ![7, 8, 15, 16].includes(n)),
    );
    expect(requiredRoundIndexes(FORCE_TEMPLATE, { TENS: true, REV: true })).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(requiredRoundIndexes(FORCE_TEMPLATE, { COMP: true })).toEqual([9, 10, 11, 12, 13, 14]);
  });
});

// ── 2 and 3. Every value of both directions equals Excel ────────────────────

describe.each(DIRECTION_NAMES)('%s — the template on the Excel sample job matches Excel', (direction) => {
  const result = recalc(direction);
  const expectedRows = EXCEL.directions[direction].rows;
  const summary = EXCEL.directions[direction].summary;

  it('nothing is awaiting input or invalid', () => {
    expect(errorsOf(result)).toEqual([]);
  });

  it.each(expectedRows.map((row, i) => [row.input.PT, i] as const))(
    'point %s kN: every Excel value',
    (_pt, i) => {
      const failures: string[] = [];
      for (const [key, expected] of Object.entries(expectedRows[i].excel)) {
        const why = mismatch(result.rowResults[i][`M_${key}`], expected, EXACT_ROW_KEYS.has(key));
        if (why) failures.push(`${direction} PT=${expectedRows[i].input.PT} ${key}: ${why}`);
      }
      expect(failures).toEqual([]);
    },
  );

  it('the DT column equals Excel DT on every row', () => {
    const failures = result.rowResults
      .map((cells, i) => mismatch(cells.M_DT, summary.DT, false) && `row ${i}: ${mismatch(cells.M_DT, summary.DT, false)}`)
      .filter(Boolean);
    expect(failures).toEqual([]);
  });

  it('summary FN, F0, F0CLSN, WORSTN, CLS and LLV', () => {
    const failures = (
      [
        ['FN', summary.FN, false],
        ['F0', summary.F0, false],
        ['F0CLSN', summary.F0_CLASS, true],
        ['WORSTN', summary.WORST_POINT_CLASS, true],
        ['CLS', summary.DIRECTION_CLASS, true],
        ['LLV', 0.001, false],
      ] as const
    )
      .map(([id, expected, exact]) => {
        const why = mismatch(result.summary[id], expected, exact);
        return why && `${direction} SUMMARY_${id}: ${why}`;
      })
      .filter(Boolean);
    expect(failures).toEqual([]);
  });
});

// ── 4. REV unticked, Run 3′ left blank ──────────────────────────────────────

describe.each(DIRECTION_NAMES)('%s — REV unticked, U3R/S3R and the Run 3′ rounds left blank', (direction) => {
  const result = recalc(direction, { rev: false });

  it('every row computes and nothing is awaiting input', () => {
    expect(errorsOf(result)).toEqual([]);
  });

  it('F3R and V are "-" on every row', () => {
    for (const cells of result.rowResults) {
      expect(cells.M_F3R).toEqual({ value: '-' });
      expect(cells.M_V).toEqual({ value: '-' });
    }
  });

  it('DT is taken over Runs 1–3 only (the same 0.4 °C spread in this sample)', () => {
    for (const cells of result.rowResults) {
      expect(mismatch(cells.M_DT, EXCEL.directions[direction].summary.DT, false)).toBeNull();
    }
  });
});

// ── 5. The owner's check in the builder's Test Data (the guide's numbers) ───

/**
 * What the guide tells the owner to type, and what the screen then shows. The
 * guide copies these strings; the test proves them. Formula columns show at
 * most 4 decimals (formatColumnValueForDisplay); summary fields show String(value).
 */
const GUIDE_CHECK = {
  rows: [1, 9] as const, // the 2 kN and 50 kN Tension rows of EXCEL
  row2kN: { F1: '1.9996', Q1: '0.0191', CLS: '0.5', URES: '0.0003', U: '0.2013', CMC: '0.21', REPU: '0.21' },
  summary: { FN: '50', F0: '0.06', CLS: '2', LLV: '0.001' },
};

describe('Test Data check of the guide — Tension, the 2 kN and 50 kN rows only', () => {
  // Built exactly as RecorderTemplateBuilderPage's Test Data run() builds it:
  // every ENV_TEMP_R1..R16 key (R9..R16 left blank), REPORT_TO_N kN, UUC_RES
  // 0.01, UUC_TO_N N, only REC_REV ticked, Preview as direction T, DIR_IN_Z1..Z3.
  const tension = EXCEL.directions.Tension;
  const { start, end } = tension.temperatures_run1_run2_run3_run3prime;
  const env: Record<string, number | null> = {};
  for (let n = 1; n <= 16; n++) env[`ENV_TEMP_R${n}`] = null;
  for (let run = 0; run < 4; run++) {
    env[`ENV_TEMP_R${run * 2 + 1}`] = start[run];
    env[`ENV_TEMP_R${run * 2 + 2}`] = end[run];
  }
  env.REPORT_TO_N = 1000;
  env.UUC_RES = 0.01;
  env.UUC_TO_N = 1;
  for (const id of recordCheckboxIds(FORCE_TEMPLATE)) env[`REC_${id}`] = id === 'REV' ? 1 : 0;
  env.DIR_IS_T = 1;
  env.DIR_IS_C = 0;
  [env.DIR_IN_Z1, env.DIR_IN_Z2, env.DIR_IN_Z3] = tension.residualZero;

  const allRows = rowsOf('Tension');
  const result = evaluateMockup(FORCE_TEMPLATE, GUIDE_CHECK.rows.map((i) => allRows[i]), env, STANDARDS);
  const shown = (key: string, cell: MockupCellResult) =>
    formatColumnValueForDisplay(cell.value as number | string | null, FORCE_COLUMNS.find((c) => c.id === key)!);

  it('the 2 kN row equals the full-job values (Excel), and shows the text the guide lists', () => {
    const cells = result.rows[0];
    const expected = tension.rows[GUIDE_CHECK.rows[0]].excel;
    for (const [key, text] of Object.entries(GUIDE_CHECK.row2kN)) {
      const cell = cells[`M_${key}`];
      expect(mismatch(cell, expected[key as keyof typeof expected], EXACT_ROW_KEYS.has(key)), key).toBeNull();
      expect(shown(key, cell), key).toBe(text);
    }
  });

  it('the summary equals the full-job values, and shows the text the guide lists', () => {
    expect(errorsOf({ ...result, rowResults: result.rows, computedRows: [] })).toEqual([]);
    expect(mismatch(result.summary.FN, tension.summary.FN, false)).toBeNull();
    expect(mismatch(result.summary.F0, tension.summary.F0, false)).toBeNull();
    expect(mismatch(result.summary.CLS, tension.summary.DIRECTION_CLASS, true)).toBeNull();
    expect(mismatch(result.summary.LLV, 0.001, false)).toBeNull();
    for (const [id, text] of Object.entries(GUIDE_CHECK.summary)) {
      expect(String(result.summary[id].value), id).toBe(text);
    }
  });

  it('with the 2 kN row alone FN is 2, not 50 — why the guide types the 50 kN row too', () => {
    const alone = evaluateMockup(FORCE_TEMPLATE, [allRows[1]], env, STANDARDS);
    expect(alone.summary.FN.value).toBe(2);
    expect(alone.summary.CLS.value).toBe('N/A');
  });
});
