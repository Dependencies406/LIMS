/**
 * phase67eCrossheadSpeedTemplate.test.ts
 *
 * Phase 67E Task 3: the "Crosshead Speed ASTM E2658" template
 * (fixtures/crossheadE2658Template.ts), run through the real calculator
 * (recalculateRecord, once per direction, the stopwatch as the 9th argument)
 * on job SCS-CAL-26040, matches docs/CROSSHEAD_E2658_SPEC.md §8.
 *   a. verifyTemplate gives no issues; 46 columns, recordStandards, INS5
 *   b. Ascending, the 11 §8 rows: every value within half a unit of its
 *      printed last digit; CLS 'A', REPU the printed U, T3 0; the summary
 *   c. the same inputs as Descending give the same results
 *   d. stopwatch not picked: every stopwatch-dependent cell awaits input
 *   e. the 1/3 warning, on a synthetic standard (k1 0.05)
 *   f. classes B, D and N/A; a direction of class N/A shows no 1/3 warning
 *   g. buildTemplateDocument
 *   h. the owner check (RESULT Task 4 step 3): the 2 and 40 mm/min rows
 */

import { describe, it, expect } from 'vitest';
import type { RecordRow, RoundEnvironment } from '../../types';
import type { StandardsById } from '../recorderTemplateMockup';
import type { RecordStandardEnv } from '../recordEnvironment';
import { recalculateRecord } from '../recordRecalculation';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { buildTemplateDocument } from '../../../scripts/importRecorderTemplate';
import { CROSSHEAD_SPEED_TEMPLATE } from './fixtures/crossheadE2658Template';

// ── Inputs ──────────────────────────────────────────────────────────────────

const DMN_001 = makeStandardKey('CAL-DMN-001', 'mm');
/** Phase 67E case e: U_std = 0.05 mm everywhere, no bias. */
const SYNTHETIC = makeStandardKey('CAL-DMN-SYN', 'mm');

const STANDARDS: StandardsById = {
  [DMN_001]: { coefficients: [0, 1], outputUnit: 'mm', constants: { k1: 0.0034, k2: 0.01, k3: 0.031, k4: 0.062 } },
  [SYNTHETIC]: { coefficients: [0, 1], outputUnit: 'mm', constants: { k1: 0.05, k2: 0, k3: 0, k4: 0 } },
};

/** Spec §2: CAL-ELC-001's K1-K3, picked once per record. */
const PICKED: RecordStandardEnv = {
  declared: [{ id: 'SW', label: 'Stopwatch' }],
  picks: { SW: { equipmentId: 'CAL-ELC-001', constants: { k1: 0.0000018, k2: 0.00336, k3: 0.01 } } },
};
const NOT_PICKED: RecordStandardEnv = { declared: [{ id: 'SW', label: 'Stopwatch' }], picks: {} };

type SpeedInput = [number, number, number, number, number, number, number, number, number, number];

/** Spec §8 row inputs: S, then start, end, time of runs 1, 2, 3. */
const SPEC_INPUTS: SpeedInput[] = [
  [2, 3.01774, 11.01992, 239.96, 3.014456, 11.01755, 239.94, 3.01482, 11.01823, 239.11],
  [5, 2.0392, 7.07658, 60.18, 2.03551, 7.08992, 60.44, 2.03499, 7.06692, 60.1],
  [10, 3.07234, 13.10254, 59.98, 3.07781, 13.0081, 59.29, 3.08899, 13.09822, 60.01],
  [20, 10.13618, 30.15438, 60.08, 10.11121, 30.19982, 60.01, 10.23445, 30.29981, 60.11],
  [30, 10.13558, 40.21818, 60.1, 10.14482, 40.182, 59.98, 10.14802, 40.22833, 60.12],
  [40, 20.04398, 60.24241, 60.41, 20.042221, 60.29928, 60.32, 20.059821, 60.11022, 60.22],
  [60, 20.40928, 80.44776, 60.01, 20.5221, 80.27731, 59.71, 20.279, 80.8727, 60.44],
  [100, 34.13596, 134.65808, 60.31, 34.12228, 135.0001, 60.44, 34.0018, 134.5582, 60.13],
  [150, 50.28044, 200.4994, 60.09, 50.281111, 200.99811, 60.16, 50.44822, 200.11332, 59.89],
  [200, 80.08182, 280.37382, 60.11, 80.088111, 280.11822, 59.99, 80.08621, 281.0011, 60.25],
  [250, 80.66004, 330.4241, 59.96, 80.23492, 331.4422, 60.2, 80.49111, 330.1103, 59.99],
];

/**
 * Spec §8, as printed. Column → template id: v_avg VAVG, e1-e3 % E1P-E3P,
 * Rep % REP, u_c % UC, nu_eff NU, k K, U % UP. Class and Printed U % are compared exactly.
 */
const SPEC_TABLE: Array<{ S: number; printed: Record<string, string>; REPU: number }> = [
  ['2', '2.00348', '-0.0439', '-0.0637', '-0.4133', '0.3694', '0.29392', '71.2', '2.04', '0.5984', 0.6],
  ['5', '5.02116', '-0.4443', '-0.3510', '-0.4689', '0.1179', '0.36521', '21086.7', '2.00', '0.7305', 0.74],
  ['10', '10.03010', '-0.3343', '-0.4896', '-0.0756', '0.4141', '0.21981', '21.7', '2.13', '0.4674', 0.47],
  ['20', '20.03515', '0.0423', '-0.4245', '-0.1430', '0.4668', '0.16397', '4.2', '2.87', '0.4705', 0.48],
  ['30', '30.03334', '-0.1084', '-0.1571', '-0.0675', '0.0896', '0.06657', '87.1', '2.03', '0.1351', 0.35],
  ['40', '39.95773', '0.1863', '-0.1086', '0.2404', '0.3490', '0.11792', '2.8', '4.53', '0.5338', 0.54],
  ['60', '60.07550', '-0.0474', '-0.0757', '-0.2537', '0.2062', '0.07480', '3.6', '3.31', '0.2474', 0.35],
  ['100', '100.16262', '-0.0054', '-0.1432', '-0.3379', '0.3324', '0.10359', '2.6', '4.53', '0.4689', 0.47],
  ['150', '150.08337', '0.0040', '-0.2103', '0.0400', '0.2503', '0.08669', '3.0', '3.31', '0.2867', 0.35],
  ['200', '200.02338', '0.0373', '-0.0317', '-0.0406', '0.0779', '0.04469', '21.8', '2.13', '0.0950', 0.35],
  ['250', '249.98806', '0.0277', '-0.1489', '0.1359', '0.2847', '0.09100', '2.9', '4.53', '0.4119', 0.42],
].map(([S, VAVG, E1P, E2P, E3P, REP, UC, NU, K, UP, REPU]) => ({
  S: Number(S),
  printed: { VAVG, E1P, E2P, E3P, REP, UC, NU, K, UP } as Record<string, string>,
  REPU: REPU as number,
}));

const rowsOf = (inputs: SpeedInput[], standard = DMN_001): RecordRow[] =>
  inputs.map(([S, ST1, EN1, TM1, ST2, EN2, TM2, ST3, EN3, TM3]) => ({
    M_S: S,
    M_STD: standard,
    M_ST1: ST1,
    M_EN1: EN1,
    M_TM1: TM1,
    M_ST2: ST2,
    M_EN2: EN2,
    M_TM2: TM2,
    M_ST3: ST3,
    M_EN3: EN3,
    M_TM3: TM3,
  }));

const specRows = (...speeds: number[]): SpeedInput[] => speeds.map((s) => SPEC_INPUTS.find((input) => input[0] === s)!);

/** Rounds 1-12 (both directions, start/end of runs 1-3) all 26.4 °C. */
const ENVIRONMENT: RoundEnvironment[] = Array.from({ length: 12 }, (_, i) => ({ roundIndex: i + 1, temperatureC: 26.4 }));

/** ASC, DES and INS1-6 all ticked. */
function ticks(): Record<string, boolean> {
  const values: Record<string, boolean> = {};
  for (const id of recordCheckboxIds(CROSSHEAD_SPEED_TEMPLATE)) values[id] = true;
  return values;
}

function recalc(rows: RecordRow[], current: 'AS' | 'DS' = 'AS', recordStandards: RecordStandardEnv = PICKED) {
  return recalculateRecord(
    CROSSHEAD_SPEED_TEMPLATE,
    rows,
    ENVIRONMENT,
    STANDARDS,
    null,
    { uucResolution: '0.01', uucUnit: 'mm/min' },
    { checkboxIds: recordCheckboxIds(CROSSHEAD_SPEED_TEMPLATE), values: ticks() },
    { directionIds: directionIds(CROSSHEAD_SPEED_TEMPLATE), current },
    recordStandards,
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

/** Space-separated UTF-16 code units, hex, as one string (the prompt's INS5 Thai, decoded here on its own). */
const chars = (hex: string) => String.fromCharCode(...hex.split(' ').map((h) => parseInt(h, 16)));

const INS5_THAI = chars(
  '0e2b 0e19 0e49 0e32 0e08 0e2d 0e41 0e2a 0e14 0e07 0e1c 0e25 0e0a 0e31 0e14 0e40 0e08 0e19 0020 0e2d 0e48 0e32 0e19 ' +
    '0e07 0e48 0e32 0e22 0020 0e04 0e48 0e32 0e28 0e39 0e19 0e22 0e4c 0e19 0e34 0e48 0e07 0020 0e15 0e2d 0e1a 0e2a 0e19 ' +
    '0e2d 0e07 0e15 0e48 0e2d 0e01 0e32 0e23 0e15 0e31 0e49 0e07 0e04 0e48 0e32 0e04 0e27 0e32 0e21 0e40 0e23 0e47 0e27',
);

/** Task 2's section M, in order: 11 typed columns, then 35 formula columns. */
const COLUMN_IDS = [
  'S', 'STD', 'ST1', 'EN1', 'TM1', 'ST2', 'EN2', 'TM2', 'ST3', 'EN3', 'TM3',
  'D1', 'D2', 'D3', 'V1', 'V2', 'V3', 'VAVG', 'E1P', 'E2P', 'E3P', 'EMAX', 'REP', 'CLSN', 'CLS', 'DAVG', 'TAVG',
  'USTD', 'BSTD', 'USD', 'UCALD', 'UDRD', 'UBSD', 'UCALT', 'UDRT', 'UBST', 'URST', 'URSS', 'UC', 'NU', 'K', 'UP',
  'CMC', 'REPU', 'UREF', 'T3',
];

// ── a. Verify ───────────────────────────────────────────────────────────────

describe('a. Crosshead Speed ASTM E2658 template — Verify and shape', () => {
  it('verifyTemplate gives no issues', () => {
    expect(verifyTemplate(CROSSHEAD_SPEED_TEMPLATE)).toEqual([]);
  });

  it('46 section-M columns in Task 2 order, no numberFormat; stopwatch per record, DMN per row', () => {
    const columns = CROSSHEAD_SPEED_TEMPLATE.sections[0].columns;
    expect(CROSSHEAD_SPEED_TEMPLATE.sections.map((section) => section.id)).toEqual(['M']);
    expect(columns).toHaveLength(46);
    expect(columns.map((column) => column.id)).toEqual(COLUMN_IDS);
    expect(columns.map((column) => column.order)).toEqual(COLUMN_IDS.map((_, i) => i));
    expect(columns.filter((column) => 'numberFormat' in column)).toEqual([]);
    expect(CROSSHEAD_SPEED_TEMPLATE.recordStandards).toEqual([{ id: 'SW', label: 'Stopwatch', categories: ['ELC'] }]);
    expect(CROSSHEAD_SPEED_TEMPLATE.standardCategories).toEqual(['DMN']);
    expect(CROSSHEAD_SPEED_TEMPLATE.reportBlocks ?? []).toEqual([]);
    expect(CROSSHEAD_SPEED_TEMPLATE.directionInputs ?? []).toEqual([]);
  });

  it('INS5 is the speed wording, English and Thai, and must be ticked', () => {
    const ins5 = CROSSHEAD_SPEED_TEMPLATE.recordInputs!.find((input) => input.id === 'INS5')!;
    expect(ins5.label).toBe(`Legible display, stable zero, responds to the speed setting. / ${INS5_THAI}`);
    expect(ins5.mustBeTicked).toBe(true);
    expect(INS5_THAI).toHaveLength(69);
  });
});

// ── b. Ascending, spec §8 ───────────────────────────────────────────────────

describe('b. Ascending, SCS-CAL-26040 — every value equals spec §8', () => {
  const result = recalc(rowsOf(SPEC_INPUTS));

  it('nothing is awaiting input or invalid', () => {
    expect(errorsOf(result)).toEqual([]);
  });

  it.each(SPEC_TABLE.map((row, i) => [row.S, i] as const))('S = %s mm/min: every §8 value', (_s, i) => {
    const expected = SPEC_TABLE[i];
    const failures: string[] = [];
    for (const [key, printed] of Object.entries(expected.printed)) {
      const why = offPrinted(value(result, i, key), printed);
      if (why) failures.push(`S=${expected.S} ${key}: ${why}`);
    }
    if (value(result, i, 'CLS') !== 'A') failures.push(`S=${expected.S} CLS: app ${value(result, i, 'CLS')}`);
    const repu = value(result, i, 'REPU');
    if (typeof repu !== 'number' || Math.abs(repu - expected.REPU) > 1e-9) {
      failures.push(`S=${expected.S} REPU: app ${repu}, spec ${expected.REPU}`);
    }
    if (value(result, i, 'T3') !== 0) failures.push(`S=${expected.S} T3: app ${value(result, i, 'T3')}`);
    expect(failures).toEqual([]);
  });

  it('summary: class A, no 1/3 warning', () => {
    expect(result.summary.CLSN).toEqual({ value: 1 });
    expect(result.summary.CLS).toEqual({ value: 'A' });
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

// ── d. Stopwatch not picked ─────────────────────────────────────────────────

describe('d. stopwatch not picked', () => {
  const result = recalc(rowsOf(SPEC_INPUTS), 'AS', NOT_PICKED);
  const AWAITING = ['UCALT', 'UDRT', 'UBST', 'URST', 'UC', 'NU', 'K', 'UP', 'REPU', 'UREF', 'T3'];
  const COMPUTED = ['VAVG', 'E1P', 'E2P', 'E3P', 'REP'];

  it('every stopwatch-dependent cell is awaiting input on every row, none is a number', () => {
    const failures: string[] = [];
    result.rowResults.forEach((cells, i) => {
      for (const key of AWAITING) {
        const cell = cells[`M_${key}`];
        if (typeof cell?.value === 'number') failures.push(`row ${i} ${key}: a number (${cell.value})`);
        if (cell?.error?.kind !== 'awaiting-input') failures.push(`row ${i} ${key}: ${cell?.error?.kind ?? 'no error'}`);
      }
    });
    expect(failures).toEqual([]);
  });

  it('the speed, the errors, Rep and the class still compute', () => {
    result.rowResults.forEach((cells, i) => {
      for (const key of COMPUTED) {
        expect(cells[`M_${key}`].error, `row ${i} ${key}`).toBeUndefined();
        expect(offPrinted(cells[`M_${key}`].value, SPEC_TABLE[i].printed[key]), `row ${i} ${key}`).toBeNull();
      }
      expect(cells.M_CLS).toEqual({ value: 'A' });
    });
  });
});

// ── e. The 1/3 warning ──────────────────────────────────────────────────────

describe('e. the 1/3 warning (synthetic standard: k1 0.05, k2 k3 k4 0)', () => {
  // U_ref ≈ 0.05 / travel * 100: 0.62 % at 2 mm/min (8 mm), 0.99 % at 5 (5 mm),
  // 0.05 % at 100 (100 mm), 0.02 % at 250 (250 mm); class A's limit / 3 = 0.167 %.
  const result = recalc(rowsOf(specRows(2, 5, 100, 250), SYNTHETIC));

  it('T3 = 1 at 2 and 5 mm/min, 0 at 100 and 250; T3W 1 with the speeds named', () => {
    expect(errorsOf(result)).toEqual([]);
    expect(result.rowResults.map((cells) => [cells.M_CLS.value, cells.M_T3.value])).toEqual([
      ['A', 1],
      ['A', 1],
      ['A', 0],
      ['A', 0],
    ]);
    expect(result.summary.T3W).toEqual({ value: 1 });
    expect(result.warnings?.T3W.text).toBe("at 2, 5 mm/min the standards' U exceeds 1/3 of the allowed error");
    expect(result.warnings?.T3W.unresolved).toEqual([]);
  });
});

// ── f. Classes ──────────────────────────────────────────────────────────────

/** S 10, every run starts at 0 and takes 60 s, so v_i = EN_i. */
const synthetic = (en1: number, en2: number, en3: number): SpeedInput => [10, 0, en1, 60, 0, en2, 60, 0, en3, 60];

describe('f. classes (Table 1, %)', () => {
  it('EN 9.94 / 9.94 / 9.94: EMAX 0.6036 %, REP 0 → B', () => {
    const result = recalc(rowsOf([synthetic(9.94, 9.94, 9.94)]));
    expect(errorsOf(result)).toEqual([]);
    expect(value(result, 0, 'EMAX') as number).toBeCloseTo((10 - 9.94) / 9.94 * 100, 12);
    expect(value(result, 0, 'EMAX') as number).toBeCloseTo(0.6036, 4);
    expect(value(result, 0, 'REP')).toBe(0);
    expect(value(result, 0, 'CLS')).toBe('B');
    expect(result.summary.CLS).toEqual({ value: 'B' });
  });

  it('EN 10 / 10 / 9.7: REP 3.0928 % → D', () => {
    const result = recalc(rowsOf([synthetic(10, 10, 9.7)]));
    expect(errorsOf(result)).toEqual([]);
    expect(value(result, 0, 'REP') as number).toBeCloseTo((10 - 9.7) / 9.7 * 100, 12);
    expect(value(result, 0, 'REP') as number).toBeCloseTo(3.0928, 4);
    expect(value(result, 0, 'CLS')).toBe('D');
    expect(result.summary.CLS).toEqual({ value: 'D' });
  });

  it('EN 8 / 8 / 8: N/A, T3 0; that direction shows no 1/3 warning though its 2 mm/min row alone would', () => {
    // Descending: §8's 2 mm/min row (class A, T3 = 1 with the synthetic standard) and the 8/8/8 row (25 %).
    const result = recalc(rowsOf([...specRows(2), synthetic(8, 8, 8)], SYNTHETIC), 'DS');
    expect(errorsOf(result)).toEqual([]);
    expect(result.rowResults.map((cells) => [cells.M_CLS.value, cells.M_T3.value])).toEqual([
      ['A', 1],
      ['N/A', 0],
    ]);
    expect(result.summary.CLSN).toEqual({ value: 99 });
    expect(result.summary.CLS).toEqual({ value: 'N/A' });
    expect(result.summary.T3W).toEqual({ value: 0 });
    expect(result.warnings ?? {}).toEqual({});
  });
});

// ── g. buildTemplateDocument ────────────────────────────────────────────────

describe('g. buildTemplateDocument', () => {
  it('keeps the name, the 46 columns, the 12 rounds and the stopwatch', () => {
    const doc = buildTemplateDocument(CROSSHEAD_SPEED_TEMPLATE, 'eqt', 'uid', () => 'ts');
    expect(doc.name).toBe('Crosshead Speed ASTM E2658');
    expect(doc.sections[0].columns).toHaveLength(46);
    expect(doc.roundCount).toBe(12);
    expect(doc.environmentRounds).toHaveLength(12);
    expect(doc.recordStandards).toEqual([{ id: 'SW', label: 'Stopwatch', categories: ['ELC'] }]);
    expect(doc.standardCategories).toEqual(['DMN']);
    expect(doc.status).toBe('draft');
  });
});

// ── h. The owner check in docs/PHASE_67E_RESULT.md (Task 4 step 3) ──────────

describe('h. owner check: Test Data, Ascending, the 2 and 40 mm/min rows only', () => {
  const result = recalc(rowsOf(specRows(2, 40)));

  it('Class A and Reported U 0.60 and 0.54; Direction class A; no 1/3 warning', () => {
    expect(errorsOf(result)).toEqual([]);
    expect(result.rowResults.map((cells) => [cells.M_CLS.value, cells.M_REPU.value])).toEqual([
      ['A', 0.6],
      ['A', 0.54],
    ]);
    expect(Object.fromEntries(Object.entries(result.summary).map(([id, cell]) => [id, String(cell.value)]))).toEqual({
      CLSN: '1',
      CLS: 'A',
      T3W: '0',
    });
    expect(result.warnings ?? {}).toEqual({});
  });
});
