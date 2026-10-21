/**
 * phase50d3bAutomaticRemark.test.ts
 *
 * Phase 50D3B Task 1 — the gate, written before the code. The Excel's three
 * automatic Remark sentences (sheet Report, W142–W147 → A158 / A247), written
 * as one report text block with two new report-text-only functions that take
 * bare column names:
 *
 *   POINTS_WHERE(PT, FLAG)     the PT of every row whose FLAG is 1, as NUMTEXT
 *                              writes it, joined with ", "
 *   CROSSOVER_POINT(PT, STD)   the first PT equal to the row before's, measured
 *                              with another piece of equipment, as NUMTEXT
 *
 *   A. twelve cases on a small one-direction template, each sentence exact
 *   B. the Force template on the 49I golden inputs = the Excel's A158 / A247
 *   C. the two functions on their own: "" and the errors
 *   D. Verify
 *   E. a custom function of the same name still works in a column formula
 *
 * Everything goes through evaluateMockup / evaluate (block context),
 * verifyTemplate and the exported functions. The Force set-up is
 * phase50d2CertificateText.test.ts's.
 */

import { describe, it, expect } from 'vitest';
import type { RecordColumn, RecordRow, RecorderTemplate, ReportBlock, RoundEnvironment } from '../../types';
import { evaluate, parseExpression, FormulaEvaluationError, type CellValue } from '../../modules/recorder/formula';
import {
  columnTextFunctionArity,
  crossoverPoint,
  isColumnTextFunction,
  pointsWhere,
  standardEquipmentId,
} from '../../modules/recorder/formula/textFunctions';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey, parseStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_COLUMNS, FORCE_CUSTOM_FUNCTIONS, FORCE_TEMPLATE } from './fixtures/forceIso7500Template';

// ── The sentences (exact, from the prompt) ──────────────────────────────────

const S1 =
  'Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information.';
const S2 = (p: string, u: string) =>
  'In accordance with ISO 7500-1 multi-range verification, the two ' + p + ' ' + u +
  ' calibration points define the crossover between the low-capacity and high-capacity load cells.';
const S3 = (list: string, u: string, s: string) =>
  'Measurement results at the ' + list + ' ' + u + ' point' + s +
  " lie outside the laboratory's scope of accreditation and are therefore reported as non-accredited results.";
const LINE = (parts: string[]) => (parts.length === 0 ? '' : 'Remark:  ' + parts.join(' '));

/** The Excel's cached A158 = A247 for the 49I golden data. */
const EXCEL_A158 = LINE([S1]);

// ── The REM block of "The design", one line ─────────────────────────────────

const C20 = 'col_sum(M_B20) >= 1 and col_sum(M_B20) < 5';
const CX = 'CROSSOVER_POINT(M_PT, M_STD) != ""';
const NA = 'col_sum(M_NA) > 0';

const REM_TEXT =
  `{"Remark: " if (${C20}) or (${CX}) or (${NA}) or REMARK != "" else ""}` +
  `{" ${S1}" if ${C20} else ""}` +
  `{" In accordance with ISO 7500-1 multi-range verification, the two " if ${CX} else ""}` +
  `{CROSSOVER_POINT(M_PT, M_STD)}` +
  `{" " if ${CX} else ""}` +
  `{DIR_UNIT if ${CX} else ""}` +
  `{" calibration points define the crossover between the low-capacity and high-capacity load cells." if ${CX} else ""}` +
  `{" Measurement results at the " if ${NA} else ""}` +
  `{POINTS_WHERE(M_PT, M_NA)}` +
  `{" " if ${NA} else ""}` +
  `{DIR_UNIT if ${NA} else ""}` +
  `{" point" if ${NA} else ""}` +
  `{"s" if col_sum(M_NA) > 1 else ""}` +
  `{" lie outside the laboratory's scope of accreditation and are therefore reported as non-accredited results." if ${NA} else ""}` +
  `{" " if REMARK != "" else ""}{REMARK}`;

const textBlock = (text: string, id = 'REM'): ReportBlock => ({
  id,
  label: 'Remark',
  order: 0,
  kind: 'text',
  columns: [],
  defaultRowCount: 0,
  text,
});
const REM_BLOCK = textBlock(REM_TEXT);

/** The two helper columns of "The design", added at the end of section M. */
const helperColumns = (firstOrder: number): RecordColumn[] => [
  { id: 'B20', label: 'Below 20 %', order: firstOrder, type: 'formula', expression: '1 if M_PT > 0 and M_PT < 0.2 * SUMMARY_FN else 0' },
  { id: 'NA', label: 'Not accredited', order: firstOrder + 1, type: 'formula', expression: '1 if M_PT > 0 and M_CMC == "-" else 0' },
];

const CMC_FUNCTION = FORCE_CUSTOM_FUNCTIONS.find((fn) => fn.name === 'cmc')!;
const CMC_EXPRESSION = FORCE_COLUMNS.find((column) => column.id === 'CMC')!.expression!;

it('the sentences use U+2013 EN DASH and the plain ASCII apostrophe; the REM text has no line break', () => {
  const EN_DASH = String.fromCharCode(0x2013);
  const APOSTROPHE = String.fromCharCode(0x27);
  const RIGHT_QUOTE = String.fromCharCode(0x2019);
  expect(S1).toContain(`20${EN_DASH}100`);
  expect([...S1].filter((ch) => ch === EN_DASH)).toHaveLength(1);
  expect(S3('x', 'u', '')).toContain(`laboratory${APOSTROPHE}s`);
  expect(S3('x', 'u', '')).not.toContain(RIGHT_QUOTE);
  expect(REM_TEXT).toContain(`20${EN_DASH}100`);
  expect(REM_TEXT).not.toContain(RIGHT_QUOTE);
  expect(REM_TEXT).not.toMatch(/[\r\n]/);
  // The fixture's CMC column, as the prompt quotes it.
  expect(CMC_EXPRESSION).toBe('"-" if M_PT == 0 else cmc(DIR_IS_T, M_PT * REPORT_TO_N)');
});

// ── A. The twelve cases ─────────────────────────────────────────────────────

const A = makeStandardKey('CAL-FRC-003', 'eq1');
const A2 = makeStandardKey('CAL-FRC-003', 'eq2');
const B = makeStandardKey('CAL-FRC-004', 'eq1');
const C = makeStandardKey('CAL-FRC-005', 'eq1');

function smallTemplate(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 'tpl50d3b',
    name: 'Remark rules',
    equipmentTypeId: 'e',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['T'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'M',
        label: 'Measurement',
        order: 0,
        columns: [
          { id: 'PT', label: 'Cal. point', order: 0, type: 'number' },
          { id: 'STD', label: 'Standard', order: 1, type: 'standard' },
          { id: 'CMC', label: 'CMC (%)', order: 2, type: 'formula', expression: CMC_EXPRESSION },
          ...helperColumns(3),
        ],
      },
    ],
    summaryFields: [{ id: 'FN', label: 'Highest point F_N', type: 'number', expression: 'col_max(M_PT)' }],
    customFunctions: [CMC_FUNCTION],
    recordInputs: [{ id: 'TENS', label: 'Tension performed', type: 'checkbox' }],
    directions: [{ id: 'T', label: 'Tension', enabledBy: 'TENS' }],
    reportBlocks: [REM_BLOCK],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u',
    updatedBy: 'u',
    ...overrides,
  } as RecorderTemplate;
}

type Unit = 'kN' | 'N';

function smallEnv(unit: Unit) {
  return environmentToEnvMap(
    [],
    unit,
    { uucResolution: '0.01', uucUnit: 'N' },
    { checkboxIds: ['TENS'], values: { TENS: true } },
    { directionIds: ['T'], current: 'T' },
  );
}

const rowsOfPoints = (points: Array<[number, string]>): RecordRow[] => points.map(([pt, std]) => ({ M_PT: pt, M_STD: std }));

function remText(template: RecorderTemplate, unit: Unit, points: Array<[number, string]>, remark: string) {
  const result = evaluateMockup(template, rowsOfPoints(points), smallEnv(unit), {}, {}, {
    DIR_NAME: 'Tension',
    DIR_UNIT: unit,
    UUC_UNIT: 'N',
    REMARK: remark,
  });
  return result.texts!.REM;
}

const CASE_1: Array<[number, string]> = [[0, A], [20, A], [40, A], [60, A], [80, A], [100, A]];

const CASES: Array<[string, Unit, Array<[number, string]>, string, string]> = [
  ['1. no rule applies', 'kN', CASE_1, '', ''],
  ['2. two points below 20 %', 'kN', [[0, A], [5, A], [10, A], [20, A], [50, A], [100, A]], '', LINE([S1])],
  ['3. five points below 20 %: no sentence', 'kN', [[0, A], [2, A], [4, A], [6, A], [8, A], [10, A], [50, A], [100, A]], '', ''],
  ['4. 20 is not below 20 % of 100', 'kN', [[0, A], [20, A], [50, A], [100, A]], '', ''],
  ['5. crossover at 50', 'kN', [[0, A], [20, A], [50, A], [50, B], [100, B]], '', LINE([S2('50', 'kN')])],
  ['6. same equipment, another equation: no crossover', 'kN', [[0, A], [20, A], [50, A], [50, A2], [100, A2]], '', ''],
  ['7. only the first crossover is named', 'kN', [[0, A], [20, A], [50, A], [50, B], [80, B], [80, C], [100, C]], '', LINE([S2('50', 'kN')])],
  ['8. N, thousands comma', 'N', [[0, A], [1000, A], [2000, A], [2000, B], [5000, B]], '', LINE([S2('2,000', 'N')])],
  ['9. one point below 1 N: not accredited', 'N', [[0, A], [0.9, A], [1, A], [2, A], [3, A], [4, A]], '', LINE([S3('0.9', 'N', '')])],
  ['10. two points above 247,000 N', 'kN', [[0, A], [100, A], [200, A], [250, A], [300, A]], '', LINE([S3('250, 300', 'kN', 's')])],
  [
    '11. all three rules and a free remark',
    'kN',
    [[0, A], [0.0005, A], [2, A], [50, A], [50, B], [100, B], [250, B]],
    'Grip replaced.',
    LINE([S1, S2('50', 'kN'), S3('0.0005, 250', 'kN', 's'), 'Grip replaced.']),
  ],
  ['12. only the free remark', 'kN', CASE_1, 'Grip replaced.', 'Remark:  Grip replaced.'],
];

describe('A. the three rules on a small one-direction template', () => {
  it('the template verifies clean', () => {
    expect(verifyTemplate(smallTemplate())).toEqual([]);
  });

  it.each(CASES)('%s', (_name, unit, points, remark, expected) => {
    expect(remText(smallTemplate(), unit, points, remark)).toEqual({ text: expected, unresolved: [] });
  });
});

// ── B. The Force template on the 49I golden inputs ──────────────────────────

type DirectionName = keyof typeof EXCEL.directions;
const DIRECTION_ID: Record<DirectionName, string> = { Tension: 'T', Compression: 'C' };
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

function equationIdOf(equation: string): string {
  return equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(standard.equipmentId, equationIdOf(standard.equation));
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

function environment(): RoundEnvironment[] {
  const rounds: RoundEnvironment[] = [];
  (Object.keys(EXCEL.directions) as DirectionName[]).forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      const roundIndex = d * 8 + run * 2 + 1;
      rounds.push({ roundIndex, temperatureC: start[run] });
      rounds.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  return rounds;
}

const ALL_TICKED: Record<string, boolean> = Object.fromEntries(recordCheckboxIds(FORCE_TEMPLATE).map((id) => [id, true]));

function zerosOf(direction: DirectionName): Record<string, string> {
  const zeros = EXCEL.directions[direction].residualZero;
  return { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) };
}

function forceEnv(direction: DirectionName) {
  return environmentToEnvMap(
    environment(),
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: recordCheckboxIds(FORCE_TEMPLATE), values: ALL_TICKED },
    {
      directionIds: directionIds(FORCE_TEMPLATE),
      current: DIRECTION_ID[direction],
      inputs: { ids: directionInputIds(FORCE_TEMPLATE), values: zerosOf(direction) },
    },
  );
}

/** The Force fixture with B20 and NA appended to section M and the REM block — in the test only. */
const FORCE_WITH_REM: RecorderTemplate = {
  ...FORCE_TEMPLATE,
  sections: [{ ...FORCE_TEMPLATE.sections[0], columns: [...FORCE_COLUMNS, ...helperColumns(FORCE_COLUMNS.length)] }],
  reportBlocks: [REM_BLOCK],
};

describe("B. the Force template on the 49I golden inputs gives the Excel's A158 / A247", () => {
  it('Verify accepts it', () => {
    expect(verifyTemplate(FORCE_WITH_REM)).toEqual([]);
  });

  it.each(['Tension', 'Compression'] as DirectionName[])('%s', (direction) => {
    const result = evaluateMockup(FORCE_WITH_REM, rowsOf(direction), forceEnv(direction), STANDARDS, {}, {
      DIR_NAME: direction,
      DIR_UNIT: EXCEL.job.reportUnit,
      UUC_UNIT: EXCEL.job.uucUnit,
      REMARK: '',
    });
    // The Excel's W142 = W230 = 2, no crossover, no non-accredited point.
    expect(result.summary.FN).toEqual({ value: 50 });
    expect(result.rows.map((row) => row.M_B20.value)).toEqual([0, 1, 1, 0, 0, 0, 0, 0, 0, 0]);
    expect(result.rows.map((row) => row.M_NA.value)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(result.texts).toEqual({ REM: { text: EXCEL_A158, unresolved: [] } });
    expect(EXCEL_A158).toBe(
      'Remark:  Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information.',
    );
  });
});

// ── C. The functions on their own ───────────────────────────────────────────

function run(expression: string, rows: Array<Record<string, CellValue>>) {
  return evaluate(parseExpression(expression), {
    kind: 'block',
    block: {},
    rows,
    env: {},
    summary: {},
    customFunctions: {},
    textPlaceholder: {},
  });
}

function errorOf(action: () => unknown): FormulaEvaluationError {
  try {
    action();
  } catch (error) {
    expect(error).toBeInstanceOf(FormulaEvaluationError);
    return error as FormulaEvaluationError;
  }
  throw new Error('expected an error');
}

describe('C. POINTS_WHERE', () => {
  it('names, arity 2', () => {
    expect(isColumnTextFunction('POINTS_WHERE')).toBe(true);
    expect(isColumnTextFunction('CROSSOVER_POINT')).toBe(true);
    expect(isColumnTextFunction('FIXED')).toBe(false);
    expect(isColumnTextFunction('col_sum')).toBe(false);
    expect(columnTextFunctionArity('POINTS_WHERE')).toBe(2);
    expect(columnTextFunctionArity('CROSSOVER_POINT')).toBe(2);
  });

  it('the flagged points in row order, as NUMTEXT writes them; 0 is skipped', () => {
    const rows = [
      { M_PT: 1, M_F: 1 },
      { M_PT: 2, M_F: 0 },
      { M_PT: 2.5, M_F: 1 },
      { M_PT: 1234.5, M_F: 1 },
    ];
    expect(run('POINTS_WHERE(M_PT, M_F)', rows)).toBe('1, 2.5, 1,234.5');
    expect(pointsWhere(rows, 'M_PT', 'M_F')).toBe('1, 2.5, 1,234.5');
  });

  it('no flagged row → ""', () => {
    expect(run('POINTS_WHERE(M_PT, M_F)', [{ M_PT: 1, M_F: 0 }, { M_PT: 2, M_F: 0 }])).toBe('');
  });

  it('FLAG empty in a row → awaiting input', () => {
    expect(errorOf(() => run('POINTS_WHERE(M_PT, M_F)', [{ M_PT: 1, M_F: 1 }, { M_PT: 2, M_F: null }])).kind).toBe('awaiting-input');
  });

  it('FLAG "x" → invalid computation', () => {
    expect(errorOf(() => run('POINTS_WHERE(M_PT, M_F)', [{ M_PT: 1, M_F: 'x' }])).kind).toBe('invalid-computation');
  });

  it('PT empty or text in a flagged row → awaiting input / invalid computation; in an unflagged row it is not read', () => {
    expect(errorOf(() => run('POINTS_WHERE(M_PT, M_F)', [{ M_PT: null, M_F: 1 }])).kind).toBe('awaiting-input');
    expect(errorOf(() => run('POINTS_WHERE(M_PT, M_F)', [{ M_PT: '-', M_F: 1 }])).kind).toBe('invalid-computation');
    expect(run('POINTS_WHERE(M_PT, M_F)', [{ M_PT: null, M_F: 0 }, { M_PT: 3, M_F: 1 }])).toBe('3');
  });

  it('no rows → awaiting input; a column in no row → invalid computation', () => {
    expect(errorOf(() => run('POINTS_WHERE(M_PT, M_F)', [])).kind).toBe('awaiting-input');
    const unknown = errorOf(() => run('POINTS_WHERE(M_PT, M_ZZ)', [{ M_PT: 1, M_F: 1 }]));
    expect(unknown.kind).toBe('invalid-computation');
    expect(unknown.message).toBe("'M_ZZ' is not a known column.");
  });

  it('arguments that are not two column names → invalid computation', () => {
    expect(errorOf(() => run('POINTS_WHERE(M_PT)', [{ M_PT: 1, M_F: 1 }])).kind).toBe('invalid-computation');
    expect(errorOf(() => run('POINTS_WHERE(M_PT * 2, M_F)', [{ M_PT: 1, M_F: 1 }])).kind).toBe('invalid-computation');
  });
});

describe('C. CROSSOVER_POINT', () => {
  it('no equal neighbours → ""; one row → ""', () => {
    expect(run('CROSSOVER_POINT(M_PT, M_STD)', rowsOfPoints([[0, A], [10, A], [20, B]]))).toBe('');
    expect(run('CROSSOVER_POINT(M_PT, M_STD)', rowsOfPoints([[10, A]]))).toBe('');
  });

  it('the first equal pair measured with other equipment, as NUMTEXT writes it', () => {
    const rows = rowsOfPoints([[0, A], [1500, A], [1500, A2], [1500, B], [3000, B], [3000, C]]);
    expect(run('CROSSOVER_POINT(M_PT, M_STD)', rows)).toBe('1,500');
    expect(crossoverPoint(rows, 'M_PT', 'M_STD')).toBe('1,500');
  });

  it('equal PT with STD empty → awaiting input', () => {
    const error = errorOf(() => run('CROSSOVER_POINT(M_PT, M_STD)', [{ M_PT: 5, M_STD: A }, { M_PT: 5, M_STD: '' }]));
    expect(error.kind).toBe('awaiting-input');
    expect(error.message).toMatch(/^No reference standard has been selected/);
  });

  it('STD that is not a key in a compared pair → invalid computation ("no-key", "::eq")', () => {
    expect(errorOf(() => run('CROSSOVER_POINT(M_PT, M_STD)', [{ M_PT: 5, M_STD: A }, { M_PT: 5, M_STD: 'no-key' }])).kind).toBe(
      'invalid-computation',
    );
    expect(errorOf(() => run('CROSSOVER_POINT(M_PT, M_STD)', [{ M_PT: 5, M_STD: '::eq' }, { M_PT: 5, M_STD: A }])).kind).toBe(
      'invalid-computation',
    );
  });

  it('PT empty in a compared pair → awaiting input', () => {
    expect(errorOf(() => run('CROSSOVER_POINT(M_PT, M_STD)', [{ M_PT: 5, M_STD: A }, { M_PT: null, M_STD: B }])).kind).toBe(
      'awaiting-input',
    );
  });

  it('no rows → awaiting input; a column in no row → invalid computation', () => {
    expect(errorOf(() => run('CROSSOVER_POINT(M_PT, M_STD)', [])).kind).toBe('awaiting-input');
    const unknown = errorOf(() => run('CROSSOVER_POINT(M_PT, M_ZZ)', rowsOfPoints([[5, A]])));
    expect(unknown.kind).toBe('invalid-computation');
    expect(unknown.message).toBe("'M_ZZ' is not a known column.");
  });

  it.each(['CAL-FRC-003::eq1', 'X::a::b', '::eq', 'X::', 'no-key', '', 'CAL-FRC-004 - Tensile::x'])(
    'the local equipment split agrees with parseStandardKey for %j',
    (key) => {
      expect(standardEquipmentId(key)).toBe(parseStandardKey(key)?.equipmentId ?? null);
    },
  );

  it('"X::a::b" and "X::c" are the same equipment; "X::a::b" and "Y::a" are not', () => {
    expect(run('CROSSOVER_POINT(M_PT, M_STD)', [{ M_PT: 5, M_STD: 'X::a::b' }, { M_PT: 5, M_STD: 'X::c' }])).toBe('');
    expect(run('CROSSOVER_POINT(M_PT, M_STD)', [{ M_PT: 5, M_STD: 'X::a::b' }, { M_PT: 5, M_STD: 'Y::a' }])).toBe('5');
  });
});

// ── D. Verify ───────────────────────────────────────────────────────────────

const messagesOf = (template: RecorderTemplate) => verifyTemplate(template).map((issue) => issue.message);
const NAMES = ['POINTS_WHERE', 'CROSSOVER_POINT'] as const;

describe('D. Verify', () => {
  it('REM in a text block: no issue', () => {
    expect(messagesOf(smallTemplate())).toEqual([]);
  });

  it.each(NAMES)('%s in a column formula, a summary field and a table block: report text only', (name) => {
    const base = smallTemplate();
    const template = smallTemplate({
      sections: [
        {
          ...base.sections[0],
          columns: [
            ...base.sections[0].columns,
            { id: 'X', label: 'X', order: 9, type: 'formula', expression: `${name}(M_PT, M_NA)` },
          ],
        },
      ],
      summaryFields: [...base.summaryFields, { id: 'S', label: 'S', type: 'number', expression: `${name}(1, 2)` }],
      reportBlocks: [
        REM_BLOCK,
        {
          id: 'BUD',
          label: 'Budget',
          order: 1,
          kind: 'table',
          defaultRowCount: 1,
          columns: [{ id: 'X', label: 'X', order: 0, type: 'formula', expression: `${name}(1, 2)` }],
        },
      ],
    });
    expect(messagesOf(template)).toEqual([
      `M_X: '${name}' can only be used inside report text.`,
      `SUMMARY_S: '${name}' can only be used inside report text.`,
      `BUD_X: '${name}' can only be used inside report text.`,
    ]);
  });

  it('in a text block: one argument, an expression argument, a name that is not a column — an issue each', () => {
    const template = smallTemplate({
      reportBlocks: [
        textBlock('{POINTS_WHERE(M_PT)}', 'BAD1'),
        textBlock('{POINTS_WHERE(M_PT * 2, M_NA)}', 'BAD2'),
        textBlock('{CROSSOVER_POINT(M_PT, M_NOPE)}', 'BAD3'),
      ],
    });
    expect(messagesOf(template)).toEqual([
      "Report block 'BAD1', placeholder {POINTS_WHERE(M_PT)}: POINTS_WHERE expects 2 arguments, got 1.",
      "Report block 'BAD2', placeholder {POINTS_WHERE(M_PT * 2, M_NA)}: The arguments to POINTS_WHERE must be plain column names, not expressions. Write POINTS_WHERE(M_PT, M_NA), not POINTS_WHERE(M_PT * 2, M_NA).",
      "Report block 'BAD2', placeholder {POINTS_WHERE(M_PT * 2, M_NA)}: 'M_PT' is a column, which has no single value in a report block. Use a column aggregate such as col_mean(M_PT).",
      "Report block 'BAD3', placeholder {CROSSOVER_POINT(M_PT, M_NOPE)}: 'M_NOPE' is not a column in this template.",
    ]);
  });
});

// ── E. Isolation ────────────────────────────────────────────────────────────

describe('E. a custom function named POINTS_WHERE', () => {
  it('in a column formula still verifies and evaluates as the custom function', () => {
    const base = smallTemplate();
    const template = smallTemplate({
      sections: [
        {
          ...base.sections[0],
          columns: [...base.sections[0].columns, { id: 'X', label: 'X', order: 9, type: 'formula', expression: 'POINTS_WHERE(M_PT, 1)' }],
        },
      ],
      customFunctions: [...base.customFunctions, { name: 'POINTS_WHERE', params: ['a', 'b'], expression: 'a + b' }],
    });
    expect(messagesOf(template)).toEqual([]);
    const result = evaluateMockup(template, rowsOfPoints([[5, A]]), smallEnv('kN'), {}, {}, {
      DIR_NAME: 'Tension',
      DIR_UNIT: 'kN',
      UUC_UNIT: 'N',
      REMARK: '',
    });
    expect(result.rows[0].M_X).toEqual({ value: 6 });
  });
});
