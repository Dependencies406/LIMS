/**
 * phase49kCorrectionSummaryKinds.test.ts
 *
 * Phase 49K correction, part A. A summary aggregating a formula column that
 * FAILED in the filled rows takes that failure's kind: awaiting-input stays
 * quiet, invalid-computation stays red. Its message names the column:
 * `SUMMARY_WORSTN has no value because M_CLSN has no value in every row yet.`
 * "'X' is not a known column." stays only for a name the template does not
 * have. Blank rows stay ignored (49K). The trace says the same as the cells.
 *
 * Owner's screen (2026-10-11): Test Data, Force, Tension, the 2 kN and 50 kN
 * rows, Job item Unit blank. Every row's A, CLS and CLSN wait for UUC_TO_N, so
 * M_CLSN is absent from every filled row and the evaluator's aggregate says
 * "'M_CLSN' is not a known column." (evaluator.ts:696-697), in red.
 *
 *   i.   Unit blank: WORSTN, CLSN, CLS, LLV wait quietly; FN, F0, F0CLSN keep their values.
 *   ii.  Direction ticked, Z1–Z3 typed, no row typed: nothing is invalid-computation.
 *   iii. A genuine invalid-computation in M_CLS stays red in WORSTN, CLSN, CLS and LLV.
 *   iv.  An aggregate over a name the template does not have: "is not a known column".
 *   v.   Unit N, the full Excel sample: the 49I values (the commit hash is pinned in 49K case g).
 *   vi.  The trace gives the same kinds and messages as the cells for i–iii.
 */

import { describe, it, expect } from 'vitest';
import type { RecordColumn, RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';
import { evaluateMockup, type MockupCellResult } from '../recorderTemplateMockup';
import { recalculateRecord } from '../recordRecalculation';
import { traceRecord } from '../recordCalculationTrace';
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds } from '../recorderTemplateValidation';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';

// ── Force inputs (as phase49iForceTemplate / phase49kBlankRowsInSummaries build them) ──

const tension = EXCEL.directions.Tension;
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;
const equationIdOf = (equation: string) => equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const standardKey = (name: string) => {
  const s = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(s.equipmentId, equationIdOf(s.equation));
};
const STANDARDS = Object.fromEntries(
  Object.entries(EXCEL.standards).map(([name, s]) => [
    standardKey(name),
    { coefficients: [s.C0, s.C1, s.C2, s.C3], outputUnit: s.outputUnit, constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 } },
  ]),
);
const ROWS: RecordRow[] = tension.rows.map(({ input }) => {
  const row: RecordRow = { M_STD: standardKey(input.STD) };
  for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
  return row;
});
/** The owner's two rows: the 2 kN and 50 kN points (no zero-point row). */
const GUIDE_ROWS: RecordRow[] = [ROWS[1], ROWS[9]];

function environment(): RoundEnvironment[] {
  const { start, end } = tension.temperatures_run1_run2_run3_run3prime;
  const rounds: RoundEnvironment[] = [];
  for (let run = 0; run < 4; run++) {
    rounds.push({ roundIndex: run * 2 + 1, temperatureC: start[run] });
    rounds.push({ roundIndex: run * 2 + 2, temperatureC: end[run] });
  }
  return rounds;
}

const TICKS = { TENS: true, REV: true };
const ZEROS = { Z1: String(tension.residualZero[0]), Z2: String(tension.residualZero[1]), Z3: String(tension.residualZero[2]) };
const SUMMARY_IDS = ['FN', 'F0', 'F0CLSN', 'WORSTN', 'CLSN', 'CLS', 'LLV'];

function directionEnv(template: RecorderTemplate) {
  return {
    directionIds: directionIds(template),
    current: 'T',
    inputs: { ids: directionInputIds(template), values: ZEROS },
  };
}

function recalc(rows: RecordRow[], uucUnit: string, template: RecorderTemplate = FORCE_TEMPLATE) {
  return recalculateRecord(
    template,
    rows,
    environment(),
    STANDARDS,
    'kN',
    { uucResolution: '0.01', uucUnit },
    { checkboxIds: recordCheckboxIds(template), values: TICKS },
    directionEnv(template),
  );
}

function trace(rows: RecordRow[], uucUnit: string, template: RecorderTemplate = FORCE_TEMPLATE) {
  return traceRecord({
    template,
    rows,
    env: environmentToEnvMap(
      environment(),
      'kN',
      { uucResolution: '0.01', uucUnit },
      { checkboxIds: recordCheckboxIds(template), values: TICKS },
      directionEnv(template),
    ),
    standardsById: STANDARDS,
  });
}

const noInvalid = (summary: Record<string, MockupCellResult>) => {
  for (const id of SUMMARY_IDS) expect(summary[id].error?.kind, id).not.toBe('invalid-computation');
};

// ── i. Unit blank ───────────────────────────────────────────────────────────

describe('i. Job item Unit blank: the summary waits quietly', () => {
  for (const [name, rows] of [
    ["the owner's rows (2 kN, 50 kN)", GUIDE_ROWS],
    ['the owner\'s rows + blank rows left over', [...GUIDE_ROWS, {}, {}]],
    ['the 10 Excel rows (the zero point computes CLSN = 0)', ROWS],
  ] as Array<[string, RecordRow[]]>) {
    it(`${name}: WORSTN, CLSN, CLS and LLV are awaiting-input; nothing is "not a known column"`, () => {
      const { summary } = recalc(rows, '');
      for (const id of ['WORSTN', 'CLSN', 'CLS', 'LLV']) expect(summary[id].error?.kind, id).toBe('awaiting-input');
      noInvalid(summary);
      expect(JSON.stringify(summary)).not.toContain('is not a known column');
    });

    it(`${name}: FN, F0 and F0CLSN keep their values (they do not read A)`, () => {
      const blank = recalc(rows, '').summary;
      const withUnit = recalc(rows, 'N').summary;
      for (const id of ['FN', 'F0', 'F0CLSN']) {
        expect(blank[id].error, id).toBeUndefined();
        expect(blank[id], id).toEqual(withUnit[id]);
      }
    });
  }

  it("the owner's rows: WORSTN names the column; the fields after it name the summary they read", () => {
    const { summary } = recalc(GUIDE_ROWS, '');
    expect(summary.WORSTN.error).toEqual({
      kind: 'awaiting-input',
      message: 'SUMMARY_WORSTN has no value because M_CLSN has no value in every row yet.',
    });
    expect(summary.CLSN.error).toEqual({
      kind: 'awaiting-input',
      message: "SUMMARY_CLSN has no value because its dependency 'SUMMARY_WORSTN' does not have a value.",
    });
  });
});

// ── ii. Nothing typed ──────────────────────────────────────────────────────

describe('ii. direction ticked, Z1–Z3 typed, no row typed', () => {
  for (const rows of [[], [{}], [{}, {}, {}]] as RecordRow[][]) {
    it(`${rows.length} blank row(s): no summary is invalid-computation`, () => {
      noInvalid(recalc(rows, '').summary);
      noInvalid(recalc(rows, 'N').summary);
    });
  }
});

// ── iii. A genuine error stays red ─────────────────────────────────────────

/** FORCE_TEMPLATE with M_CLS forced to a genuine invalid-computation (division by zero) on every non-zero point. */
const BROKEN_CLS: RecorderTemplate = {
  ...FORCE_TEMPLATE,
  sections: FORCE_TEMPLATE.sections.map((section) => ({
    ...section,
    columns: section.columns.map((column): RecordColumn =>
      column.id === 'CLS' ? { ...column, expression: '"-" if M_PT == 0 else M_PT / 0' } : column,
    ),
  })),
};

describe('iii. a genuine invalid-computation in M_CLS stays red', () => {
  for (const [name, rows] of [
    ["the owner's rows", GUIDE_ROWS],
    ['the 10 Excel rows (zero point succeeds)', ROWS],
  ] as Array<[string, RecordRow[]]>) {
    it(`${name}: the row cells are invalid, and WORSTN, CLSN, CLS and LLV are invalid-computation`, () => {
      const result = recalc(rows, 'N', BROKEN_CLS);
      const firstNonZero = rows.findIndex((row) => row.M_PT !== 0);
      expect(result.rowResults[firstNonZero].M_CLS.error?.kind).toBe('invalid-computation');
      for (const id of ['WORSTN', 'CLSN', 'CLS', 'LLV']) {
        expect(result.summary[id].error?.kind, id).toBe('invalid-computation');
      }
      expect(result.summary.WORSTN.error?.message).toBe(
        'SUMMARY_WORSTN has no value because M_CLSN has no value in every row yet.',
      );
    });
  }
});

// ── iv. A real typo keeps its message ──────────────────────────────────────

describe('iv. an aggregate over a name the template does not have', () => {
  it('still gets "is not a known column"', () => {
    const template: RecorderTemplate = {
      ...FORCE_TEMPLATE,
      summaryFields: [{ id: 'TYPO', label: 'Typo', type: 'number', expression: 'col_max(M_NOPE)' }],
      directions: [],
      directionInputs: [],
    };
    const result = evaluateMockup(template, [{ M_PT: 2 }], {});
    expect(result.summary.TYPO.error).toEqual({ kind: 'invalid-computation', message: "'M_NOPE' is not a known column." });
  });
});

// ── v. Unit N: the 49I values ──────────────────────────────────────────────

describe('v. Unit N, the full Excel sample', () => {
  it('every summary equals the 49I values', () => {
    const { summary } = recalc(ROWS, 'N');
    for (const id of SUMMARY_IDS) expect(summary[id].error, id).toBeUndefined();
    expect(summary.FN.value).toBe(tension.summary.FN);
    expect(Math.abs((summary.F0.value as number) - tension.summary.F0)).toBeLessThan(1e-12);
    expect(summary.CLS.value).toBe(tension.summary.DIRECTION_CLASS);
    expect(summary.LLV.value).toBe(0.001);
  });

  it("the guide's two rows with the guide's zeros: FN 50, F0 0.06, CLS 2, LLV 0.001", () => {
    const { summary } = recalc(GUIDE_ROWS, 'N');
    expect([summary.FN.value, summary.F0.value, summary.CLS.value, summary.LLV.value]).toEqual([50, 0.06, 2, 0.001]);
  });
});

// ── vi. The trace says the same ────────────────────────────────────────────

describe('vi. the trace gives the same kinds and messages as the cells', () => {
  const cases: Array<[string, RecordRow[], string, RecorderTemplate]> = [
    ["i: owner's rows, Unit blank", GUIDE_ROWS, '', FORCE_TEMPLATE],
    ['i: 10 rows, Unit blank', ROWS, '', FORCE_TEMPLATE],
    ['ii: no row typed', [{}], '', FORCE_TEMPLATE],
    ["iii: owner's rows, broken CLS", GUIDE_ROWS, 'N', BROKEN_CLS],
    ['iii: 10 rows, broken CLS', ROWS, 'N', BROKEN_CLS],
  ];
  for (const [name, rows, unit, template] of cases) {
    it(name, () => {
      const cells = recalc(rows, unit, template).summary;
      const traced = trace(rows, unit, template).summary;
      for (const id of SUMMARY_IDS) {
        expect(traced[id].error, id).toEqual(cells[id].error ?? null);
        if (!cells[id].error) expect(traced[id].value, id).toBe(cells[id].value);
      }
    });
  }
});
