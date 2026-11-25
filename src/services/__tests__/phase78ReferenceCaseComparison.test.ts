/**
 * phase78ReferenceCaseComparison.test.ts
 *
 * Phase 78 - the Reference Case engine (referenceCaseComparison.ts) on Reference
 * Case no. 1 (fixtures/forceIso7500Rev3ReferenceCase.ts) and the UNMODIFIED
 * "Force ISO 7500-1 Rev.3" template (fixtures/forceIso7500Rev3Template.ts).
 *
 *   A. the gate: every value of the case matches, counted as the prompt counts
 *      them (812 stored + 304 printed = 1116 lines), and the engine computes
 *      through the same functions as the record screen and Commit
 *   B. one deliberate change at a time: exactly that value fails, with the
 *      right defect class (ADR-018 D5)
 *   C. refusals
 *
 * Each test of B and C works on its own copy (structuredClone) of the case or
 * of the template; B11 checks that the fixture objects are unchanged.
 *
 * The harness (STANDARDS, rowsOf, environment, zerosOf, recalc,
 * evaluateDirection) is phase54c2ForceRev3Template.test.ts:115-209, copied, as
 * test files export nothing.
 */

import { describe, it, expect } from 'vitest';
import type { RecordColumn, RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { recalculateRecord } from '../recordRecalculation';
import { formatColumnValueForDisplay } from '../recordingGridDocument';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds } from '../recorderTemplateValidation';
import {
  runReferenceCase,
  type ComparisonLine,
  type ReferenceCase,
  type ReferenceCaseRun,
} from '../referenceCaseComparison';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { FORCE_REV3_REFERENCE_CASE_1 } from './fixtures/forceIso7500Rev3ReferenceCase';
import { FORCE_WORKBOOK_78 } from './fixtures/forceIso7500WorkbookPrinted';

// -- The harness (phase54c2ForceRev3Template.test.ts:115-209, copied) -----------

type DirectionName = keyof typeof EXCEL.directions;
const DIRECTION_ID: Record<DirectionName, string> = { Tension: 'T', Compression: 'C' };
const DIRECTION_NAMES = Object.keys(EXCEL.directions) as DirectionName[];
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  const equationId = standard.equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return makeStandardKey(standard.equipmentId, equationId);
}

const STANDARDS: StandardsById = Object.fromEntries(
  Object.entries(EXCEL.standards).map(([name, s]) => [
    standardKey(name),
    { coefficients: [s.C0, s.C1, s.C2, s.C3], outputUnit: s.outputUnit, constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 } },
  ]),
);

function rowsOf(direction: DirectionName): RecordRow[] {
  return EXCEL.directions[direction].rows.map(({ input }) => {
    const row: RecordRow = { M_STD: standardKey(input.STD) };
    for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
    return row;
  });
}

/** Rounds d*8 + run*2 + 1 (start) and + 2 (end). */
function environment(): RoundEnvironment[] {
  const rounds: RoundEnvironment[] = [];
  DIRECTION_NAMES.forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      const roundIndex = d * 8 + run * 2 + 1;
      rounds.push({ roundIndex, temperatureC: start[run] });
      rounds.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  return rounds;
}

// Rev.3's record inputs are Rev.2's (phase54c2ForceRev3Template.test.ts b.).
const CHECKBOX_IDS = recordCheckboxIds(FORCE_REV3_TEMPLATE);
const ALL_TICKED: Record<string, boolean> = Object.fromEntries(CHECKBOX_IDS.map((id) => [id, true]));

function zerosOf(direction: DirectionName): Record<string, string> {
  const zeros = EXCEL.directions[direction].residualZero;
  return { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) };
}

/** Columns, REV ticked, every round recorded (phase54c2ForceRev3Template.test.ts:165-180); `rows` may be changed. */
function recalc(template: RecorderTemplate, direction: DirectionName, rows: RecordRow[] = rowsOf(direction)) {
  return recalculateRecord(
    template,
    rows,
    environment(),
    STANDARDS,
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: recordCheckboxIds(template), values: ALL_TICKED },
    {
      directionIds: directionIds(template),
      current: DIRECTION_ID[direction],
      inputs: { ids: directionInputIds(template), values: zerosOf(direction) },
    },
  );
}

/** The text blocks' evaluation (phase54c2ForceRev3Template.test.ts:191-209); `rows` may be changed. */
function evaluateDirection(template: RecorderTemplate, direction: DirectionName, rows: RecordRow[] = rowsOf(direction)) {
  const env = environmentToEnvMap(
    environment(),
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: recordCheckboxIds(template), values: ALL_TICKED },
    {
      directionIds: directionIds(template),
      current: DIRECTION_ID[direction],
      inputs: { ids: directionInputIds(template), values: zerosOf(direction) },
    },
  );
  return evaluateMockup(template, rows, env, STANDARDS, {}, {
    DIR_NAME: direction,
    DIR_UNIT: EXCEL.job.reportUnit,
    UUC_UNIT: EXCEL.job.uucUnit,
    REMARK: '',
  });
}

// -- Helpers ------------------------------------------------------------------------

const ROWS_0_TO_9 = Array.from({ length: 10 }, (_, i) => i);
const ROWS_1_TO_9 = ROWS_0_TO_9.slice(1);
const BOTH = ['T', 'C'];

/** Taken before any test runs; B11 compares the fixtures with them at the end. */
const CASE_SNAPSHOT = JSON.stringify(FORCE_REV3_REFERENCE_CASE_1);
const TEMPLATE_SNAPSHOT = structuredClone(FORCE_REV3_TEMPLATE);

const caseCopy = (): ReferenceCase => structuredClone(FORCE_REV3_REFERENCE_CASE_1);
const templateCopy = (): RecorderTemplate => structuredClone(FORCE_REV3_TEMPLATE);

function columnOf(template: RecorderTemplate, id: string): RecordColumn {
  const column = template.sections[0].columns.find((c) => c.id === id);
  if (!column) throw new Error(`the template has no column ${id}`);
  return column;
}

const COLUMN_BY_KEY = new Map(FORCE_REV3_TEMPLATE.sections[0].columns.map((column) => [`M_${column.id}`, column]));

let gate: ReferenceCaseRun | undefined;
/** Reference Case no. 1 on the unmodified template, run once. */
function gateRun(): ReferenceCaseRun {
  gate ??= runReferenceCase(FORCE_REV3_TEMPLATE, FORCE_REV3_REFERENCE_CASE_1);
  return gate;
}

const failedLines = (run: ReferenceCaseRun) => run.lines.filter((line) => line.outcome === 'fail');

function readable(line: ComparisonLine): string {
  const where = line.kind === 'column' ? `row ${line.row} ${line.key}` : `${line.kind} ${line.key}`;
  return `${line.direction} ${where} ${line.check} ${line.outcome}: ${line.defectClass ?? ''} ${line.detail ?? ''}`;
}

/** Where a line points, and its class. */
function brief(line: ComparisonLine) {
  return {
    direction: line.direction,
    kind: line.kind,
    ...(line.row !== undefined ? { row: line.row } : {}),
    key: line.key,
    check: line.check,
    defectClass: line.defectClass,
  };
}

function lineAt(
  run: ReferenceCaseRun,
  direction: string,
  kind: ComparisonLine['kind'],
  key: string,
  check: ComparisonLine['check'],
  row?: number,
): ComparisonLine {
  const found = run.lines.filter(
    (line) => line.direction === direction && line.kind === kind && line.key === key && line.check === check && line.row === row,
  );
  expect(found).toHaveLength(1);
  return found[0];
}

const columnLines = (directions: string[], rows: number[], key: string, check: ComparisonLine['check'], defectClass: string) =>
  directions.flatMap((direction) => rows.map((row) => ({ direction, kind: 'column', row, key, check, defectClass })));

// -- A. The gate ----------------------------------------------------------------------

describe('A. the gate: Reference Case no. 1 on the unmodified Rev.3 template', () => {
  it('A1 no line fails, and run.passed is true', () => {
    const run = gateRun();
    expect(failedLines(run).map(readable)).toEqual([]);
    expect(run.passed).toBe(true);
    expect(run).toMatchObject({
      caseId: 'force-iso-7500-1-rev3-case-1',
      templateId: FORCE_REV3_TEMPLATE.id,
      templateName: 'Force ISO 7500-1 Rev.3',
      templateVersion: FORCE_REV3_TEMPLATE.version,
      source: 'legacy-workbook',
      tolerance: { relative: 1e-9, absolute: 1e-12 },
    });
  });

  it('A2 counts: stored 812 pass / 0 fail, reported 304 / 0; 1116 lines', () => {
    const run = gateRun();
    expect(run.counts).toEqual({ stored: { pass: 812, fail: 0 }, reported: { pass: 304, fail: 0 } });
    expect(run.lines).toHaveLength(1116);
    // The planner's arithmetic, per direction: 40 stored x 10 rows + 6 summary; 12 printed x 10 rows + 32 texts.
    const tally = (direction: string, kind: ComparisonLine['kind'], check: ComparisonLine['check']) =>
      run.lines.filter((line) => line.direction === direction && line.kind === kind && line.check === check).length;
    for (const direction of BOTH) {
      expect({
        direction,
        columnStored: tally(direction, 'column', 'stored'),
        summary: tally(direction, 'summary', 'stored'),
        columnReported: tally(direction, 'column', 'reported'),
        text: tally(direction, 'text', 'reported'),
      }).toEqual({ direction, columnStored: 400, summary: 6, columnReported: 120, text: 32 });
    }
    // Every line is one of those four.
    expect(run.lines.filter((line) => line.kind !== 'column' && line.kind !== 'text' && line.kind !== 'summary')).toEqual([]);
    expect(run.lines.filter((line) => line.kind === 'summary' && line.check !== 'stored')).toEqual([]);
    expect(run.lines.filter((line) => line.kind === 'text' && line.check !== 'reported')).toEqual([]);
  });

  it('A3 notChecked: CLSN, B20, NA, PTNZ (rows 0-9) and summary CLSN, for T then C - 10 entries', () => {
    const expected = BOTH.flatMap((direction) => [
      ...['M_CLSN', 'M_B20', 'M_NA', 'M_PTNZ'].map((key) => ({ direction, kind: 'column', key, rows: ROWS_0_TO_9 })),
      { direction, kind: 'summary', key: 'CLSN' },
    ]);
    expect(gateRun().notChecked).toEqual(expected);
    expect(gateRun().notChecked).toHaveLength(10);
  });

  it('A4 the worst relative difference is at most 1e-9', () => {
    const worst = gateRun().worstRelativeDifference;
    expect(worst).not.toBeNull();
    expect(worst!.value).toBeLessThanOrEqual(1e-9);
  });

  it('A5 same path: every actual equals what recalculateRecord and evaluateMockup give for the same inputs', () => {
    const referenceCase = FORCE_REV3_REFERENCE_CASE_1;
    // The case's inputs are the ones phase54c2ForceRev3Template.test.ts:127-162 builds.
    expect(referenceCase.inputs.standards).toEqual(STANDARDS);
    expect(referenceCase.inputs.environment).toEqual(environment());
    expect(referenceCase.inputs.environment).toHaveLength(16);
    expect(referenceCase.inputs.recordInputs).toEqual(ALL_TICKED);
    expect([referenceCase.inputs.uucResolution, referenceCase.inputs.uucUnit]).toEqual([
      EXCEL.job.uucResolution,
      EXCEL.job.uucUnit,
    ]);
    expect(Object.keys(referenceCase.inputs.directions)).toEqual(BOTH);
    for (const name of DIRECTION_NAMES) {
      expect(referenceCase.inputs.directions[DIRECTION_ID[name]]).toStrictEqual({
        rows: rowsOf(name),
        reportUnit: EXCEL.job.reportUnit,
        inputs: zerosOf(name),
      });
    }

    const run = gateRun();
    let compared = 0;
    for (const name of DIRECTION_NAMES) {
      const id = DIRECTION_ID[name];
      const live = recalc(FORCE_REV3_TEMPLATE, name);
      const texts = evaluateDirection(FORCE_REV3_TEMPLATE, name).texts ?? {};
      const differences: string[] = [];
      for (const line of run.lines.filter((l) => l.direction === id)) {
        let want: unknown;
        if (line.kind === 'column') {
          const cell = live.rowResults[line.row!][line.key];
          want =
            line.check === 'stored'
              ? cell.value
              : formatColumnValueForDisplay(cell.value as string | number | null, COLUMN_BY_KEY.get(line.key)!);
        } else if (line.kind === 'summary') {
          want = live.summary[line.key].value;
        } else {
          want = texts[line.key].text;
        }
        if (!Object.is(line.actual, want)) differences.push(`${readable(line)} - live path gives ${JSON.stringify(want)}`);
        compared++;
      }
      expect(differences).toEqual([]);
    }
    expect(compared).toBe(1116);
  });

  it('A6 plain JSON: the case and the run survive JSON.parse(JSON.stringify(x)); two runs are deep-equal', () => {
    const referenceCase = FORCE_REV3_REFERENCE_CASE_1;
    expect(JSON.parse(JSON.stringify(referenceCase))).toStrictEqual(referenceCase);
    const run = gateRun();
    expect(JSON.parse(JSON.stringify(run))).toStrictEqual(run);
    expect(runReferenceCase(FORCE_REV3_TEMPLATE, referenceCase)).toStrictEqual(run);
  });

  it('A7 (added) deviations: LLV and the 15 owner-decision text blocks, in each direction, copied onto their lines', () => {
    const ownerDecisions = Object.entries(FORCE_WORKBOOK_78.textBasis)
      .filter(([, basis]) => basis.basis === 'owner-decision')
      .map(([id, basis]) => ({ id, note: basis.note }));
    expect(ownerDecisions).toHaveLength(15);
    const withDeviation = gateRun().lines.filter((line) => line.deviation !== undefined);
    expect(withDeviation.map((line) => ({ direction: line.direction, kind: line.kind, key: line.key, deviation: line.deviation }))).toEqual(
      BOTH.flatMap((direction) => [
        { direction, kind: 'summary', key: 'LLV', deviation: FORCE_REV3_REFERENCE_CASE_1.expected[direction].summary.LLV.deviation },
        ...ownerDecisions.map(({ id, note }) => ({ direction, kind: 'text', key: id, deviation: note })),
      ]),
    );
    expect(FORCE_REV3_REFERENCE_CASE_1.expected.T.summary.LLV.deviation).toBe(
      "Not taken from the workbook (Report A77 prints '1 kN'). Owner decision 2026-10-11: r is converted to " +
        'the reporting unit first; class 2 gives 100 x 0.00001 kN.',
    );
  });
});

// -- B. One deliberate change, exactly that value reported --------------------------

describe('B. one deliberate change: exactly that value fails, with its defect class', () => {
  it('B1 Tension row 1 (2 kN) M_F1 stored x (1 + 1e-6): one failed line, calculation; its printed line passes', () => {
    expect(EXCEL.directions.Tension.rows[1].input.PT).toBe(2);
    const changed = caseCopy();
    const value = changed.expected.T.rows[1].M_F1;
    value.stored = (value.stored as number) * (1 + 1e-6);
    const run = runReferenceCase(FORCE_REV3_TEMPLATE, changed);
    expect(failedLines(run).map(brief)).toEqual([
      { direction: 'T', kind: 'column', row: 1, key: 'M_F1', check: 'stored', defectClass: 'calculation' },
    ]);
    expect(lineAt(run, 'T', 'column', 'M_F1', 'reported', 1).outcome).toBe('pass');
  });

  it('B2 Compression row 7 (30 kN) M_REPU printed "0.29" -> "0.30": one failed line, reported-text; its stored line passes', () => {
    expect(EXCEL.directions.Compression.rows[7].input.PT).toBe(30);
    const changed = caseCopy();
    expect(changed.expected.C.rows[7].M_REPU.reported).toBe('0.29');
    changed.expected.C.rows[7].M_REPU.reported = '0.30';
    const run = runReferenceCase(FORCE_REV3_TEMPLATE, changed);
    expect(failedLines(run).map(brief)).toEqual([
      { direction: 'C', kind: 'column', row: 7, key: 'M_REPU', check: 'reported', defectClass: 'reported-text' },
    ]);
    expect(lineAt(run, 'C', 'column', 'M_REPU', 'stored', 7).outcome).toBe('pass');
  });

  it('B3 Tension text OVERALL changed by one character: one failed line, reported-text', () => {
    const changed = caseCopy();
    const text = changed.expected.T.texts.OVERALL.text;
    expect(text).toBe('Overall class of the calibrated range (Tension) = 2');
    changed.expected.T.texts.OVERALL.text = `${text.slice(0, -1)}3`;
    const run = runReferenceCase(FORCE_REV3_TEMPLATE, changed);
    expect(failedLines(run).map(brief)).toEqual([
      { direction: 'T', kind: 'text', key: 'OVERALL', check: 'reported', defectClass: 'reported-text' },
    ]);
  });

  it('B4 Tension row 1 M_REPU stored + 1e-12: fails (exact, no tolerance), calculation', () => {
    const changed = caseCopy();
    const value = changed.expected.T.rows[1].M_REPU;
    expect(value.exact).toBe(true);
    const before = value.stored as number;
    value.stored = before + 1e-12;
    // Within the case tolerance: only `exact` makes it fail.
    expect(Math.abs((value.stored as number) - before) <= 1e-9 * Math.abs(before)).toBe(true);
    const run = runReferenceCase(FORCE_REV3_TEMPLATE, changed);
    expect(failedLines(run).map(brief)).toEqual([
      { direction: 'T', kind: 'column', row: 1, key: 'M_REPU', check: 'stored', defectClass: 'calculation' },
    ]);
  });

  it("B5 the tolerance is the case's own", () => {
    const loose = caseCopy();
    const value = loose.expected.T.rows[1].M_F1;
    value.stored = (value.stored as number) * (1 + 1e-10);
    const within = runReferenceCase(FORCE_REV3_TEMPLATE, loose);
    expect(failedLines(within).map(readable)).toEqual([]);
    expect(within.passed).toBe(true);

    const strict = caseCopy();
    strict.tolerance = { relative: 0, absolute: 0 };
    const run = runReferenceCase(FORCE_REV3_TEMPLATE, strict);
    const failed = failedLines(run);
    expect(run.tolerance).toEqual({ relative: 0, absolute: 0 });
    expect(failed.length).toBeGreaterThan(0);
    expect(failed.filter((line) => line.check !== 'stored' || line.defectClass !== 'calculation').map(readable)).toEqual([]);
  });

  it('B6 a calculation defect in the template: F1 = (<original>) * 1.001', () => {
    const changed = templateCopy();
    const f1 = columnOf(changed, 'F1');
    f1.expression = `(${f1.expression}) * 1.001`;
    const run = runReferenceCase(changed, FORCE_REV3_REFERENCE_CASE_1);
    const failed = failedLines(run);

    // M_F1 stored fails on rows 1-9 of both directions (row 0 is 0 kN: 0 x 1.001 = 0).
    expect(failed.filter((line) => line.key === 'M_F1' && line.check === 'stored').map(brief)).toEqual(
      columnLines(BOTH, ROWS_1_TO_9, 'M_F1', 'stored', 'calculation'),
    );
    // Every failed printed line of a cell whose stored line failed is 'calculation' (there are some).
    const printedOfWrongCells = failed.filter(
      (line) =>
        line.kind === 'column' &&
        line.check === 'reported' &&
        lineAt(run, line.direction, 'column', line.key, 'stored', line.row).outcome === 'fail',
    );
    expect(printedOfWrongCells.length).toBeGreaterThan(0);
    expect(printedOfWrongCells.filter((line) => line.defectClass !== 'calculation').map(readable)).toEqual([]);
    // Nothing fails for the columns F1 does not feed.
    const untouched = ['M_F2', 'M_F3', 'M_UCERT', 'M_PCAL', 'M_STEMP', 'M_DSTD', 'M_VDRIFT', 'M_LIN', 'M_YLIN'];
    expect(failed.filter((line) => untouched.includes(line.key)).map(readable)).toEqual([]);
  });

  it('B7 a display-only defect in the template: REPU decimals 2 -> 3', () => {
    const changed = templateCopy();
    const repu = columnOf(changed, 'REPU');
    expect(repu.numberFormat).toEqual({ notation: 'fixed', decimals: 2 });
    repu.numberFormat = { notation: 'fixed', decimals: 3 };
    const run = runReferenceCase(changed, FORCE_REV3_REFERENCE_CASE_1);
    expect(run.counts.stored).toEqual({ pass: 812, fail: 0 });
    expect(failedLines(run).map(brief)).toEqual(columnLines(BOTH, ROWS_1_TO_9, 'M_REPU', 'reported', 'reported-text'));
    expect(failedLines(run)).toHaveLength(18);
  });

  it("B8 a cell with an error: Tension row 1 input M_S1 = null - M_F1 fails with the app's own message; no line on an error passes", () => {
    const changed = caseCopy();
    changed.inputs.directions.T.rows[1].M_S1 = null;
    const run = runReferenceCase(FORCE_REV3_TEMPLATE, changed);

    const live = recalc(FORCE_REV3_TEMPLATE, 'Tension', changed.inputs.directions.T.rows);
    const error = live.rowResults[1].M_F1.error;
    expect(error).toBeDefined();
    const f1 = lineAt(run, 'T', 'column', 'M_F1', 'stored', 1);
    expect(f1).toMatchObject({ outcome: 'fail', defectClass: 'calculation', actual: null });
    expect(f1.detail).toContain(error!.message);

    const texts = evaluateDirection(FORCE_REV3_TEMPLATE, 'Tension', changed.inputs.directions.T.rows).texts ?? {};
    const onAnError = (line: ComparisonLine) =>
      (line.kind === 'column' && live.rowResults[line.row!][line.key]?.error !== undefined) ||
      (line.kind === 'summary' && live.summary[line.key]?.error !== undefined) ||
      (line.kind === 'text' && texts[line.key].unresolved.length > 0);
    const tensionOnErrors = run.lines.filter((line) => line.direction === 'T' && onAnError(line));
    expect(tensionOnErrors.length).toBeGreaterThan(1);
    expect(tensionOnErrors.filter((line) => line.outcome === 'pass').map(readable)).toEqual([]);
  });

  it('B9 dash rules: "-" -> 0 at Tension row 0 M_QM fails; a number -> "-" at Tension row 1 M_QM fails', () => {
    const zero = caseCopy();
    expect(zero.expected.T.rows[0].M_QM.stored).toBe('-');
    zero.expected.T.rows[0].M_QM.stored = 0;
    expect(failedLines(runReferenceCase(FORCE_REV3_TEMPLATE, zero)).map(brief)).toEqual([
      { direction: 'T', kind: 'column', row: 0, key: 'M_QM', check: 'stored', defectClass: 'calculation' },
    ]);

    const dash = caseCopy();
    expect(typeof dash.expected.T.rows[1].M_QM.stored).toBe('number');
    dash.expected.T.rows[1].M_QM.stored = '-';
    expect(failedLines(runReferenceCase(FORCE_REV3_TEMPLATE, dash)).map(brief)).toEqual([
      { direction: 'T', kind: 'column', row: 1, key: 'M_QM', check: 'stored', defectClass: 'calculation' },
    ]);
  });

  it('B10 an unresolved placeholder: DFN = {NUMTEXT(SUMMARY_NOPE)} - the DFN lines fail, reported-text, naming it', () => {
    const changed = templateCopy();
    const dfn = (changed.reportBlocks ?? []).find((block) => block.id === 'DFN');
    expect(dfn?.text).toBe('{NUMTEXT(SUMMARY_FN)}');
    dfn!.text = '{NUMTEXT(SUMMARY_NOPE)}';
    const run = runReferenceCase(changed, FORCE_REV3_REFERENCE_CASE_1);
    const failed = failedLines(run);
    expect(failed.map(brief)).toEqual(
      BOTH.map((direction) => ({ direction, kind: 'text', key: 'DFN', check: 'reported', defectClass: 'reported-text' })),
    );
    for (const line of failed) expect(line.detail).toContain('Unresolved: {NUMTEXT(SUMMARY_NOPE)}');
  });

  it('B11 (added, guard) the fixture objects are unchanged after every run above', () => {
    expect(JSON.stringify(FORCE_REV3_REFERENCE_CASE_1)).toBe(CASE_SNAPSHOT);
    expect(FORCE_REV3_TEMPLATE).toStrictEqual(TEMPLATE_SNAPSHOT);
  });
});

// -- C. Refusals ----------------------------------------------------------------------

describe('C. refusals: runReferenceCase throws, naming the reason', () => {
  const attempt = (template: RecorderTemplate, referenceCase: ReferenceCase = FORCE_REV3_REFERENCE_CASE_1) =>
    () => runReferenceCase(template, referenceCase);

  it('C1 a template with directions: []', () => {
    expect(attempt({ ...templateCopy(), directions: [] })).toThrow(
      "Template 'Force ISO 7500-1 Rev.3' has no directions. A reference case runs only on a template with directions.",
    );
  });

  it('C2 a template with a recordStandards entry', () => {
    const template = { ...templateCopy(), recordStandards: [{ id: 'SW', label: 'Stopwatch', categories: ['ELC'] }] };
    expect(attempt(template)).toThrow("Template 'Force ISO 7500-1 Rev.3' declares per-record standards (recordStandards: SW).");
  });

  it("C3 a template with a report block of kind 'table'", () => {
    const template = templateCopy();
    template.reportBlocks = [
      ...(template.reportBlocks ?? []),
      { id: 'TBL', label: 'A table block', order: 32, kind: 'table', columns: [], defaultRowCount: 1 },
    ];
    expect(attempt(template)).toThrow("has a report block of kind 'table' (TBL).");
  });

  it('C4 a case with every direction checkbox false', () => {
    const changed = caseCopy();
    changed.inputs.recordInputs.TENS = false;
    changed.inputs.recordInputs.COMP = false;
    expect(attempt(FORCE_REV3_TEMPLATE, changed)).toThrow(
      "Reference case 'force-iso-7500-1-rev3-case-1' enables no direction: none of 'TENS' (Tension), 'COMP' (Compression) is ticked",
    );
  });

  it('C5 a case missing expected.C', () => {
    const changed = caseCopy();
    delete changed.expected.C;
    expect(attempt(FORCE_REV3_TEMPLATE, changed)).toThrow("enables direction 'Compression' (C) but has no expected values for it.");
  });

  it('C6 a case whose expected rows for T has 9 entries', () => {
    const changed = caseCopy();
    changed.expected.T.rows = changed.expected.T.rows.slice(0, 9);
    expect(attempt(FORCE_REV3_TEMPLATE, changed)).toThrow("direction 'Tension' (T): 9 expected rows but 10 input rows");
  });

  it('C7 a case with an empty input row', () => {
    const changed = caseCopy();
    const row = changed.inputs.directions.T.rows[3];
    for (const key of Object.keys(row)) row[key] = null;
    expect(attempt(FORCE_REV3_TEMPLATE, changed)).toThrow("direction 'Tension' (T): input row 3 is empty");
  });

  it('C8 (added) a case with expected values for a direction it does not enable', () => {
    const changed = caseCopy();
    changed.inputs.recordInputs.COMP = false;
    expect(attempt(FORCE_REV3_TEMPLATE, changed)).toThrow("has expected values for direction 'C', which the case does not enable.");
  });

  it('C9 (added) a case with no inputs for an enabled direction', () => {
    const changed = caseCopy();
    delete changed.inputs.directions.T;
    expect(attempt(FORCE_REV3_TEMPLATE, changed)).toThrow("enables direction 'Tension' (T) but has no inputs for it.");
  });
});
