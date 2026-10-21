/**
 * phase49g2DirInVariables.test.ts
 *
 * Phase 49G2 Task 2: DIR_IN_<ID> in the formula language — the number typed
 * into direction input <ID> for the direction being evaluated.
 *   - validated against TemplateShape.directionInputIds, in row, summary and
 *     block context; every existing DIR_ message keeps its wording
 *   - resolved from the env map: a value, a 0, and a blank (awaiting-input,
 *     never 0); a name missing from the map is invalid-computation
 *   - recalculateRecord gives each direction its own DIR_IN_*
 *   - traced as a record-level value, like DIR_IS_*
 *   - verifyTemplate end to end, and a summary field reading DIR_IN_* counts
 *     as row-visible (one value per direction, like DIR_IS_*)
 */

import { describe, it, expect } from 'vitest';
import type { DirectionInputField, RecorderTemplate } from '../../types';
import { parseExpression } from '../../modules/recorder/formula/parser';
import { evaluate, type EvaluationContext } from '../../modules/recorder/formula/evaluator';
import { FormulaEvaluationError } from '../../modules/recorder/formula/errors';
import {
  validateCustomFunctions,
  validateExpression,
  type TemplateShape,
} from '../../modules/recorder/formula/validator';
import { traceExpression, type TraceNode } from '../../modules/recorder/formula/trace';
import { recalculateRecord } from '../recordRecalculation';
import { traceRecord } from '../recordCalculationTrace';
import { environmentToEnvMap } from '../recordEnvironment';
import { directionIds, directionInputIds, rowVisibleSummaryIds, verifyTemplate } from '../recorderTemplateValidation';

const SHAPE: TemplateShape = {
  columns: ['CAL_NOM'],
  roundCount: 1,
  summaryFieldIds: [],
  customFunctions: [],
  recordCheckboxIds: ['TENS', 'COMP'],
  directionIds: ['T', 'C'],
  directionInputIds: ['Z1', 'Z2', 'Z3'],
};

function rowContext(env: EvaluationContext['env'] = {}, row: Record<string, number> = {}): EvaluationContext {
  return { kind: 'row', row, env, std: null, customFunctions: {} };
}

function run(source: string, context: EvaluationContext = rowContext()) {
  return evaluate(parseExpression(source), context);
}

function errorOf(source: string, context: EvaluationContext = rowContext()): FormulaEvaluationError {
  try {
    run(source, context);
  } catch (error) {
    if (error instanceof FormulaEvaluationError) return error;
    throw error;
  }
  throw new Error(`Expected ${source} to raise a formula error`);
}

const messages = (source: string, template: TemplateShape = SHAPE, context: 'row' | 'summary' | 'block' = 'row') =>
  validateExpression(source, { context, template: { ...template, blockColumns: [] } }).issues.map(
    (issue) => issue.message,
  );

// ── Validation ──────────────────────────────────────────────────────────────

describe('DIR_IN_* validation', () => {
  for (const context of ['row', 'summary', 'block'] as const) {
    it(`DIR_IN_Z1 is valid in ${context} context when Z1 is a direction input`, () => {
      expect(messages('(DIR_IN_Z1 + DIR_IN_Z2 + DIR_IN_Z3) / 3', SHAPE, context)).toEqual([]);
    });

    it(`an id the template does not define is an issue in ${context} context, with the closest suggestion`, () => {
      expect(messages('DIR_IN_Z9 * 2', SHAPE, context)).toEqual([
        "'DIR_IN_Z9' is not a direction input in this template. Did you mean 'DIR_IN_Z1'?",
      ]);
    });
  }

  it('a far-off id gets no suggestion', () => {
    expect(messages('DIR_IN_RESIDUALZERO')).toEqual(["'DIR_IN_RESIDUALZERO' is not a direction input in this template."]);
  });

  it('a template with no direction inputs (or authored before 49G2) accepts no DIR_IN_ name', () => {
    const { directionInputIds: _ids, ...oldShape } = SHAPE;
    expect(messages('DIR_IN_Z1', oldShape)).toEqual(["'DIR_IN_Z1' is not a direction input in this template."]);
    expect(messages('DIR_IN_Z1', { ...SHAPE, directionInputIds: [] })).toEqual([
      "'DIR_IN_Z1' is not a direction input in this template.",
    ]);
  });

  it('a direction id is not a direction input, and an input id is not a direction', () => {
    // The near-miss suggestion is the validator's usual one; only the verdict matters here.
    expect(messages('DIR_IN_T')).toEqual([
      "'DIR_IN_T' is not a direction input in this template. Did you mean 'DIR_IN_Z1'?",
    ]);
    expect(messages('DIR_IS_Z1')[0]).toMatch(/^'DIR_IS_Z1' is not a direction in this template\./);
  });

  it('every existing DIR_ message keeps its wording', () => {
    expect(messages('DIR_T + 1')).toEqual([
      "'DIR_T' is not a valid direction value. Write DIR_IS_ followed by a direction id.",
    ]);
    expect(messages('DIR_IS_Z * 2')).toEqual([
      "'DIR_IS_Z' is not a direction in this template. Did you mean 'DIR_IS_T'?",
    ]);
    expect(messages('DIR_IS_ZZZZ * 2')).toEqual(["'DIR_IS_ZZZZ' is not a direction in this template."]);
  });

  it('a custom function body cannot read DIR_IN_ directly', () => {
    const result = validateCustomFunctions(['def f(a):\n    return a - DIR_IN_Z1'], SHAPE);
    expect(result.issues.map((i) => i.message)).toContain(
      "A custom function cannot use 'DIR_IN_Z1' directly. Pass it in as a parameter instead.",
    );
  });
});

// ── Evaluation ──────────────────────────────────────────────────────────────

describe('DIR_IN_* evaluation', () => {
  it('reads a typed value in a row formula', () => {
    expect(run('CAL_NOM - DIR_IN_Z1', rowContext({ DIR_IN_Z1: 0.25 }, { CAL_NOM: 10 }))).toBe(9.75);
  });

  it('a typed 0 is a real 0', () => {
    expect(run('DIR_IN_Z1 + DIR_IN_Z2', rowContext({ DIR_IN_Z1: 0, DIR_IN_Z2: 0.5 }))).toBe(0.5);
  });

  it('a blank box (null in the map) is awaiting-input, never 0', () => {
    const error = errorOf('DIR_IN_Z1 + DIR_IN_Z2', rowContext({ DIR_IN_Z1: 0.1, DIR_IN_Z2: null }));
    expect(error.kind).toBe('awaiting-input');
    expect(error.message).toBe('DIR_IN_Z2 has no value yet.');
  });

  it('resolves in summary and block context', () => {
    const summary: EvaluationContext = { kind: 'summary', rows: [], env: { DIR_IN_Z3: 2 }, summary: {}, customFunctions: {} };
    expect(run('DIR_IN_Z3 * 5', summary)).toBe(10);
    const block: EvaluationContext = { kind: 'block', block: {}, rows: [], env: { DIR_IN_Z3: 0 }, summary: {}, customFunctions: {} };
    expect(run('DIR_IN_Z3 * 5', block)).toBe(0);
  });

  it('a name missing from the env map is invalid-computation (not a direction input of the template)', () => {
    const error = errorOf('DIR_IN_Z1', rowContext({}));
    expect(error.kind).toBe('invalid-computation');
    expect(error.message).toBe("'DIR_IN_Z1' is not a direction input in this template.");
  });

  it('a column of a section named DIR (legal before 49F) still resolves from the row', () => {
    expect(run('DIR_IN * 2', rowContext({}, { DIR_IN: 4 }))).toBe(8);
  });
});

// ── A template, end to end ──────────────────────────────────────────────────

const ZEROS: DirectionInputField[] = [
  { id: 'Z1', label: 'Zero after Run 1' },
  { id: 'Z2', label: 'Zero after Run 2' },
  { id: 'Z3', label: 'Zero after Run 3' },
];

function template(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 't1',
    name: 'Zeros',
    equipmentTypeId: 'eq1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['FRC'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [
      {
        id: 'M',
        label: 'Measurement',
        order: 0,
        columns: [
          { id: 'R', label: 'Reading', order: 0, type: 'number' },
          { id: 'C', label: 'Corrected', order: 1, type: 'formula', expression: 'M_R - DIR_IN_Z1' },
        ],
      },
    ],
    summaryFields: [
      { id: 'ZSUM', label: 'Zero sum', type: 'number', expression: 'DIR_IN_Z1 + DIR_IN_Z2 + DIR_IN_Z3' },
    ],
    customFunctions: [],
    recordInputs: [
      { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
      { id: 'COMP', label: 'Compression performed', type: 'checkbox' },
    ],
    directions: [
      { id: 'T', label: 'Tension', enabledBy: 'TENS' },
      { id: 'C', label: 'Compression', enabledBy: 'COMP' },
    ],
    directionInputs: ZEROS,
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
    ...overrides,
  };
}

describe('verifyTemplate — DIR_IN_* in formulas', () => {
  it('a column and a summary field reading DIR_IN_* verify clean', () => {
    expect(verifyTemplate(template())).toEqual([]);
  });

  it('an id the template does not define fails verification', () => {
    const messages = verifyTemplate(template({ directionInputs: ZEROS.slice(1) })).map((i) => i.message);
    expect(messages.some((m) => m.includes("'DIR_IN_Z1' is not a direction input in this template."))).toBe(true);
  });

  it('a summary field reading only DIR_IN_* is row-visible, like DIR_IS_*', () => {
    expect(rowVisibleSummaryIds(template())).toEqual(['ZSUM']);
  });
});

describe('recalculateRecord — each direction gets its own DIR_IN_*', () => {
  const ROWS = [{ M_R: 10 }];
  const T_INPUTS = { Z1: '0.1', Z2: '0', Z3: '0.2' };
  const C_INPUTS = { Z1: '-0.5', Z2: '0.5', Z3: '1' };
  const REC = { checkboxIds: ['TENS', 'COMP'], values: { TENS: true, COMP: true } };

  function recalcDirection(current: string, values: Record<string, string>) {
    const tpl = template();
    return recalculateRecord(tpl, ROWS, [], {}, 'kN', {}, REC, {
      directionIds: directionIds(tpl),
      current,
      inputs: { ids: directionInputIds(tpl), values },
    });
  }

  it('Tension and Compression read different DIR_IN_Z1, in rows and summary', () => {
    const t = recalcDirection('T', T_INPUTS);
    expect(t.rowResults[0].M_C).toEqual({ value: 9.9 });
    expect(t.summary.ZSUM.value).toBeCloseTo(0.3, 12);

    const c = recalcDirection('C', C_INPUTS);
    expect(c.rowResults[0].M_C).toEqual({ value: 10.5 });
    expect(c.summary.ZSUM).toEqual({ value: 1 });
  });

  it('a blank Z2 leaves the summary awaiting input, not Z1 + Z3', () => {
    const t = recalcDirection('T', { Z1: '0.1', Z3: '0.2' });
    expect(t.summary.ZSUM).toEqual({
      value: null,
      error: { kind: 'awaiting-input', message: 'DIR_IN_Z2 has no value yet.' },
    });
    expect(t.rowResults[0].M_C).toEqual({ value: 9.9 });
  });
});

// ── Trace ───────────────────────────────────────────────────────────────────

function findByLabel(node: TraceNode, label: string): TraceNode | null {
  if (node.label === label) return node;
  for (const child of ('inputs' in node ? node.inputs : []) as TraceNode[]) {
    const found = findByLabel(child, label);
    if (found) return found;
  }
  return null;
}

describe('DIR_IN_* in the Calculation Trace', () => {
  it('shows as a record-level value, the same provenance as DIR_IS_*', () => {
    const trace = traceExpression('DIR_IN_Z1 * DIR_IS_T', rowContext({ DIR_IN_Z1: 0.4, DIR_IS_T: 1 }));
    expect(trace.value).toBe(0.4);
    const byLabel = Object.fromEntries(trace.inputs.map((n) => [n.label, n]));
    expect(byLabel.DIR_IN_Z1.provenance).toBe('record-scalar');
    expect(byLabel.DIR_IN_Z1.value).toBe(0.4);
  });

  it('a DIR_IN_ name that failed to resolve is still labelled record-level', () => {
    const trace = traceExpression('DIR_IN_Z1 * 2', rowContext({}));
    expect(trace.error?.kind).toBe('invalid-computation');
    expect(trace.inputs.find((n) => n.label === 'DIR_IN_Z1')?.provenance).toBe('record-scalar');
  });

  it("the trace of a record cell that reads DIR_IN_Z1 shows that direction's value", () => {
    const tpl = template();
    const env = environmentToEnvMap([], 'kN', {}, undefined, {
      directionIds: directionIds(tpl),
      current: 'C',
      inputs: { ids: directionInputIds(tpl), values: { Z1: '-0.5' } },
    });
    const trace = traceRecord({ template: tpl, rows: [{ M_R: 10 }], env });
    const cell = trace.rows[0].M_C;
    expect(cell.value).toBe(10.5);
    const leaf = findByLabel(cell, 'DIR_IN_Z1');
    expect(leaf?.value).toBe(-0.5);
    expect(leaf?.provenance).toBe('record-scalar');
  });
});
