/**
 * phase63CrossheadTemplate.test.ts
 *
 * Phase 63 Task 3: the "Crosshead Displacement ASTM E2309" template
 * (fixtures/crossheadE2309Template.ts), run through the real calculator
 * (recalculateRecord, once per direction) on job SCS-CAL-26040, matches
 * docs/CROSSHEAD_E2309_SPEC.md §9.
 *   a. verifyTemplate gives no issues
 *   b. Ascending, the §9 inputs: every value within half a unit of its printed
 *      last digit; CLS and REPU exact; row 175's k is not 2; the summary
 *   c. the same inputs as Descending give the same results
 *   d. the lower-limit and 1/3 warnings, on a synthetic standard; a direction
 *      of class N/A shows neither (owner ruling, Phase 63 session)
 *   e. the greater-of rule (§4): the mm test passes while the % test fails
 *   f. the run with the largest |e%| keeps its sign (the old Excel's signed MAX)
 *   g. up2 rounds UP to 2 significant figures
 */

import { describe, it, expect } from 'vitest';
import type { RecordColumn, RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';
import type { CellValue } from '../../modules/recorder/formula';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { recalculateRecord } from '../recordRecalculation';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { CROSSHEAD_CUSTOM_FUNCTIONS, CROSSHEAD_TEMPLATE } from './fixtures/crossheadE2309Template';

// ── Inputs ──────────────────────────────────────────────────────────────────

const DMN_001 = makeStandardKey('CAL-DMN-001', 'mm');
/** Phase 63 case d: U_std = 0.01 mm everywhere, no bias. */
const SYNTHETIC = makeStandardKey('CAL-DMN-SYN', 'mm');

const STANDARDS: StandardsById = {
  [DMN_001]: { coefficients: [0, 1], outputUnit: 'mm', constants: { k1: 0.0034, k2: 0.01, k3: 0.031, k4: 0.062 } },
  [SYNTHETIC]: { coefficients: [0, 1], outputUnit: 'mm', constants: { k1: 0.01, k2: 0, k3: 0, k4: 0 } },
};

/** Spec §9 row inputs, A: B1, B2, B3 (row 175 reading 2 kept as in the Excel). */
const SPEC_INPUTS: Array<[number, number, number, number]> = [
  [25, 25.0018, 25.0022, 25.00232],
  [50, 49.99736, 49.99778, 49.99784],
  [75, 74.96082, 74.96098, 74.9612],
  [100, 99.92809, 99.92852, 99.92866],
  [125, 124.91779, 124.91833, 124.91866],
  [150, 149.93011, 149.93142, 149.93154],
  [175, 174.94715, 174.974749, 174.94786],
  [200, 199.9436, 199.94444, 199.94462],
  [225, 224.91574, 224.9159, 224.91608],
  [275, 274.86736, 274.86789, 274.8678],
  [300, 299.88228, 299.88244, 299.88326],
];

/**
 * Spec §9, as printed. Column → template id: B_avg BAVG, E_mm EMM, E% EP, R% RP,
 * Res% RESP, u_c UC, k K, U mm UMM, U% calc UP. Class and Printed U% are compared exactly.
 */
const SPEC_TABLE: Array<{ A: number; printed: Record<string, string>; CLS: string; REPU: number }> = [
  ['25', '25.00211', '-0.00232', '-0.0093', '0.00208', '0.0400', '0.01854', '2.00', '0.0371', '0.148', 0.36],
  ['50', '49.99766', '0.00264', '0.0053', '0.00096', '0.0200', '0.01875', '2.00', '0.0375', '0.075', 0.36],
  ['75', '74.96100', '0.03918', '0.0523', '0.00051', '0.0133', '0.02775', '2.00', '0.0555', '0.074', 0.21],
  ['100', '99.92842', '0.07191', '0.0720', '0.00057', '0.0100', '0.03683', '2.00', '0.0737', '0.074', 0.21],
  ['125', '124.91826', '0.08221', '0.0658', '0.00070', '0.0080', '0.04593', '2.00', '0.0919', '0.073', 0.21],
  ['150', '149.93102', '0.06989', '0.0466', '0.00095', '0.0067', '0.05506', '2.00', '0.1101', '0.073', 0.21],
  ['175', '174.95659', '0.05285', '0.0302', '0.01577', '0.0057', '0.06482', '2.00', '0.1297', '0.074', 0.21],
  ['200', '199.94422', '0.05640', '0.0282', '0.00051', '0.0050', '0.07332', '2.00', '0.1466', '0.073', 0.21],
  ['225', '224.91591', '0.08426', '0.0375', '0.00015', '0.0044', '0.08245', '2.00', '0.1649', '0.073', 0.21],
  ['275', '274.86768', '0.13264', '0.0483', '0.00019', '0.0036', '0.10074', '2.00', '0.2015', '0.073', 0.21],
  ['300', '299.88266', '0.11772', '0.0393', '0.00033', '0.0033', '0.10988', '2.00', '0.2198', '0.073', 0.21],
].map(([A, BAVG, EMM, EP, RP, RESP, UC, K, UMM, UP, REPU]) => ({
  A: Number(A),
  printed: { BAVG, EMM, EP, RP, RESP, UC, K, UMM, UP } as Record<string, string>,
  CLS: 'A',
  REPU: REPU as number,
}));

const rowsOf = (inputs: Array<[number, number, number, number]>, standard = DMN_001): RecordRow[] =>
  inputs.map(([PT, B1, B2, B3]) => ({ M_PT: PT, M_STD: standard, M_B1: B1, M_B2: B2, M_B3: B3 }));

/** Rounds 1-4 (Ascending start/end, Descending start/end) all 26.4 °C (§9). */
const ENVIRONMENT: RoundEnvironment[] = [1, 2, 3, 4].map((roundIndex) => ({ roundIndex, temperatureC: 26.4 }));

/** ASC, DES and INS1-6 all ticked. */
function ticks(): Record<string, boolean> {
  const values: Record<string, boolean> = {};
  for (const id of recordCheckboxIds(CROSSHEAD_TEMPLATE)) values[id] = true;
  return values;
}

function recalc(rows: RecordRow[], current: 'AS' | 'DS' = 'AS') {
  return recalculateRecord(
    CROSSHEAD_TEMPLATE,
    rows,
    ENVIRONMENT,
    STANDARDS,
    null,
    { uucResolution: '0.01', uucUnit: 'mm' },
    { checkboxIds: recordCheckboxIds(CROSSHEAD_TEMPLATE), values: ticks() },
    { directionIds: directionIds(CROSSHEAD_TEMPLATE), current },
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

// ── a. Verify ───────────────────────────────────────────────────────────────

describe('Crosshead ASTM E2309 template — Verify', () => {
  it('verifyTemplate gives no issues', () => {
    expect(verifyTemplate(CROSSHEAD_TEMPLATE)).toEqual([]);
  });
});

// ── b. Ascending, spec §9 ───────────────────────────────────────────────────

describe('b. Ascending, SCS-CAL-26040 — every value equals spec §9', () => {
  const result = recalc(rowsOf(SPEC_INPUTS));

  it('nothing is awaiting input or invalid', () => {
    expect(errorsOf(result)).toEqual([]);
  });

  it.each(SPEC_TABLE.map((row, i) => [row.A, i] as const))('A = %s mm: every §9 value', (_a, i) => {
    const expected = SPEC_TABLE[i];
    const failures: string[] = [];
    for (const [key, printed] of Object.entries(expected.printed)) {
      const why = offPrinted(value(result, i, key), printed);
      if (why) failures.push(`A=${expected.A} ${key}: ${why}`);
    }
    if (value(result, i, 'CLS') !== expected.CLS) failures.push(`A=${expected.A} CLS: app ${value(result, i, 'CLS')}`);
    if (value(result, i, 'REPU') !== expected.REPU) failures.push(`A=${expected.A} REPU: app ${value(result, i, 'REPU')}`);
    expect(failures).toEqual([]);
  });

  it("row 175's k is not 2 (nu_eff below the cap); every other row has nu_eff capped at 1 000 000", () => {
    SPEC_INPUTS.forEach(([a], i) => {
      const nu = value(result, i, 'NU') as number;
      if (a === 175) {
        expect(nu).toBeLessThan(1000000);
        expect(value(result, i, 'K') as number).toBeGreaterThan(2.0004);
      } else {
        expect(nu, `A=${a}`).toBe(1000000);
      }
    });
  });

  it('summary: class A, LL 4 mm, no lower-limit and no 1/3 warning', () => {
    expect(result.summary.CLSN).toEqual({ value: 1 });
    expect(result.summary.CLS).toEqual({ value: 'A' });
    expect(result.summary.LL.value).toBe(4);
    expect(result.summary.LLW).toEqual({ value: 0 });
    expect(result.summary.T3W).toEqual({ value: 0 });
    expect(result.warnings ?? {}).toEqual({});
  });
});

// ── c. Descending ───────────────────────────────────────────────────────────

describe('c. the same inputs as Descending', () => {
  it('give the same row and summary values as Ascending', () => {
    const ascending = recalc(rowsOf(SPEC_INPUTS), 'AS');
    const descending = recalc(rowsOf(SPEC_INPUTS), 'DS');
    expect(errorsOf(descending)).toEqual([]);
    expect(descending.rowResults).toEqual(ascending.rowResults);
    expect(descending.summary).toEqual(ascending.summary);
    expect(descending.warnings ?? {}).toEqual({});
  });
});

// ── d. Warnings ─────────────────────────────────────────────────────────────

describe('d. the lower-limit and 1/3 warnings (synthetic standard: k1 0.01, k2 k3 k4 0)', () => {
  // PT 2, 3, 25 with B1 = B2 = B3 = PT: no error, no spread; r = 0.01 passes
  // resolution class A by its mm limit (0.013) though 0.5 % > 0.25 % at 2 mm.
  const result = recalc(rowsOf([2, 3, 25].map((pt) => [pt, pt, pt, pt]), SYNTHETIC));

  it('class A and LL 4 mm', () => {
    expect(errorsOf(result)).toEqual([]);
    expect(result.summary.CLS).toEqual({ value: 'A' });
    expect(result.summary.LL.value).toBe(4);
  });

  it('2 and 3 mm are below the Lower Limit; at 2 and 3 mm U_std 0.01 > 0.025 / 3, at 25 mm not (0.125 / 3)', () => {
    expect(result.summary.LLW).toEqual({ value: 1 });
    expect(result.summary.T3W).toEqual({ value: 1 });
    expect(result.warnings?.LLW.text).toBe('2, 3 mm are below the Lower Limit 4 mm');
    expect(result.warnings?.T3W.text).toBe("at 2, 3 mm the standard's U exceeds 1/3 of the allowed error");
    expect(result.warnings?.LLW.unresolved).toEqual([]);
    expect(result.warnings?.T3W.unresolved).toEqual([]);
  });

  it('a direction of class N/A: LL "-" and neither warning, though the 2 mm row alone would warn (owner ruling)', () => {
    // 2 mm clean (class A, T3 = 1, below LL); 50 mm with a 5 mm error (class N/A).
    const na = recalc(rowsOf([[2, 2, 2, 2], [50, 45, 45, 45]], SYNTHETIC));
    expect(errorsOf(na)).toEqual([]);
    expect(na.rowResults.map((cells) => [cells.M_CLS.value, cells.M_T3.value])).toEqual([['A', 1], ['N/A', 0]]);
    expect(na.summary.CLS).toEqual({ value: 'N/A' });
    expect(na.summary.LL).toEqual({ value: '-' });
    expect(na.summary.LLW).toEqual({ value: 0 });
    expect(na.summary.T3W).toEqual({ value: 0 });
    expect(na.warnings).toEqual({});
  });
});

// ── e. Greater-of rule ──────────────────────────────────────────────────────

describe('e. the greater-of rule (§4)', () => {
  it('PT 2, B 2.02/2.02/2.02: |e| 0.02 mm <= 0.025 passes class A though |e%| 0.99 > 0.5', () => {
    const result = recalc(rowsOf([[2, 2.02, 2.02, 2.02]]));
    expect(errorsOf(result)).toEqual([]);
    expect(value(result, 0, 'EMM') as number).toBeCloseTo(-0.02, 12);
    expect(value(result, 0, 'EP') as number).toBeCloseTo(-0.02 / 2.02 * 100, 12);
    expect(Math.abs(value(result, 0, 'EP') as number)).toBeGreaterThan(0.5);
    expect(value(result, 0, 'CLS')).toBe('A');
    expect(result.summary.CLS).toEqual({ value: 'A' });
  });
});

// ── f. Largest-|e%| run keeps its sign ──────────────────────────────────────

describe('f. the reported error is the run with the largest |e%|, sign kept', () => {
  it('PT 10, B 9.99/10.02/10.00: run 2 (-0.1996 %) beats the signed maximum, run 1 (+0.1001 %)', () => {
    const result = recalc(rowsOf([[10, 9.99, 10.02, 10.0]]));
    expect(errorsOf(result)).toEqual([]);
    const e1 = value(result, 0, 'E1P') as number;
    expect(e1).toBeGreaterThan(0);
    expect(e1).toBe(Math.max(e1, value(result, 0, 'E2P') as number, value(result, 0, 'E3P') as number));
    expect(value(result, 0, 'RUN')).toBe(2);
    expect(value(result, 0, 'EP')).toBe(value(result, 0, 'E2P'));
    expect(value(result, 0, 'EP') as number).toBeCloseTo((10 - 10.02) / 10.02 * 100, 12);
    expect(value(result, 0, 'EMM') as number).toBeCloseTo(-0.02, 12);
  });
});

// ── The owner check in docs/PHASE_63_RESULT.md §6 ───────────────────────────

describe('owner check: Test Data, Ascending, the 25 mm and 50 mm rows only', () => {
  // As the Test Data tab shows it: formula columns at most 4 decimals, summary fields String(value).
  const result = recalc(rowsOf(SPEC_INPUTS.slice(0, 2)));

  it('Class A and Reported U 0.36 on both rows; Direction class A, Lower Limit 4, both flags 0', () => {
    expect(errorsOf(result)).toEqual([]);
    expect(result.rowResults.map((cells) => [cells.M_CLS.value, cells.M_REPU.value])).toEqual([['A', 0.36], ['A', 0.36]]);
    expect(Object.fromEntries(Object.entries(result.summary).map(([id, cell]) => [id, String(cell.value)]))).toEqual({
      CLSN: '1', CLS: 'A', LL: '4', LLW: '0', T3W: '0',
    });
  });
});

// ── g. up2 ──────────────────────────────────────────────────────────────────

describe('g. up2 rounds UP to 2 significant figures', () => {
  // The template's own up2, in a one-column template, so the input is exactly x.
  const X: RecordColumn = { id: 'X', label: 'x', order: 0, type: 'number' };
  const Y: RecordColumn = { id: 'Y', label: 'up2(x)', order: 1, type: 'formula', expression: 'up2(M_X)' };
  const probe: RecorderTemplate = {
    ...CROSSHEAD_TEMPLATE,
    sections: [{ id: 'M', label: 'Probe', order: 0, columns: [X, Y] }],
    summaryFields: [],
    customFunctions: CROSSHEAD_CUSTOM_FUNCTIONS.filter((fn) => fn.name === 'up2'),
    recordInputs: [],
    environmentRounds: [],
    directions: [],
    standardCategories: [],
  };

  it('the probe template verifies', () => {
    expect(verifyTemplate(probe)).toEqual([]);
  });

  it.each([
    [0.148, 0.15],
    [0.14, 0.14],
    [0.07, 0.07],
    [0.0731, 0.074],
  ])('up2(%s) = %s', (x, expected) => {
    const result = evaluateMockup(probe, [{ M_X: x } as Record<string, CellValue>], {});
    expect(result.rows[0].M_Y).toEqual({ value: expected });
  });
});
