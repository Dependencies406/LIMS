/**
 * phase49fDirVariables.test.ts
 *
 * Phase 49F, inside the formula module: DIR_IS_<ID> — 1 for the direction
 * being evaluated, 0 for every other direction of the template.
 *   - validated against the template's direction ids (TemplateShape.directionIds)
 *   - DIR_ is a reserved prefix for custom function names and parameters
 *   - resolved from the env map in row, summary and block context
 *   - only DIR_IS_ is intercepted by the evaluator, so a column of a section
 *     named DIR (legal before 49F) still resolves as a column
 *   - traced as a record-level value, like REC_* and UUC_*
 *   - the generic DIR_IS_{ID} doc entry exists in both languages
 */

import { describe, it, expect } from 'vitest';
import { parseExpression } from '../parser';
import { evaluate, type EvaluationContext } from '../evaluator';
import { FormulaEvaluationError } from '../errors';
import { validateCustomFunctions, validateExpression, type TemplateShape } from '../validator';
import { DIR_PATTERN_DOC } from '../variableDocs';
import { traceExpression } from '../trace';

const SHAPE: TemplateShape = {
  columns: ['CAL_NOM'],
  roundCount: 1,
  summaryFieldIds: [],
  customFunctions: [],
  recordCheckboxIds: ['TENS', 'COMP'],
  directionIds: ['T', 'C'],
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
  validateExpression(source, { context, template }).issues.map((issue) => issue.message);

// ── Validation ──────────────────────────────────────────────────────────────

describe('DIR_IS_* validation', () => {
  for (const context of ['row', 'summary', 'block'] as const) {
    it(`DIR_IS_T is valid in ${context} context when T is a direction`, () => {
      const result = validateExpression('0.26 if DIR_IS_T == 1 else 0.21', {
        context,
        template: { ...SHAPE, blockColumns: [] },
      });
      expect(result.issues).toEqual([]);
    });
  }

  it('an id the template does not define is a validation issue', () => {
    expect(messages('DIR_IS_ZZZZ * 2')).toEqual(["'DIR_IS_ZZZZ' is not a direction in this template."]);
    expect(messages('DIR_IS_Z * 2')).toEqual([
      "'DIR_IS_Z' is not a direction in this template. Did you mean 'DIR_IS_T'?",
    ]);
  });

  it('suggests the closest direction for a near miss', () => {
    const shape = { ...SHAPE, directionIds: ['TENS', 'COMP'] };
    expect(messages('DIR_IS_TENZ', shape)).toEqual([
      "'DIR_IS_TENZ' is not a direction in this template. Did you mean 'DIR_IS_TENS'?",
    ]);
  });

  it('any other DIR_ name is not a direction value', () => {
    expect(messages('DIR_T + 1')).toEqual([
      "'DIR_T' is not a valid direction value. Write DIR_IS_ followed by a direction id.",
    ]);
  });

  it('a template authored before 49F (no directionIds) accepts no DIR_IS_ name', () => {
    const { directionIds: _ids, ...oldShape } = SHAPE;
    expect(messages('DIR_IS_T', oldShape)).toEqual(["'DIR_IS_T' is not a direction in this template."]);
  });

  it('DIR_ is a reserved prefix for custom function names and parameters', () => {
    const fnResult = validateCustomFunctions(['def DIR_X(a):\n    return a'], SHAPE);
    expect(fnResult.issues.map((i) => i.message)).toContain("A custom function name cannot begin with 'DIR_'.");

    const paramResult = validateCustomFunctions(['def f(DIR_IS_T):\n    return DIR_IS_T'], SHAPE);
    expect(paramResult.issues.map((i) => i.message)).toContain("A parameter name cannot begin with 'DIR_'.");
  });

  it('a custom function body cannot read DIR_IS_ directly', () => {
    const result = validateCustomFunctions(['def f(a):\n    return a * DIR_IS_T'], SHAPE);
    expect(result.issues.map((i) => i.message)).toContain(
      "A custom function cannot use 'DIR_IS_T' directly. Pass it in as a parameter instead.",
    );
  });

  it('the original reserved prefixes keep their wording', () => {
    const result = validateCustomFunctions(['def ENV_X(a):\n    return a'], SHAPE);
    expect(result.issues.map((i) => i.message)).toContain(
      "A custom function name cannot begin with 'ENV_', 'SUMMARY_', 'STD_' or 'REPORT_'.",
    );
  });
});

// ── Evaluation ──────────────────────────────────────────────────────────────

describe('DIR_IS_* evaluation', () => {
  it('reads 1 for the direction being evaluated and 0 for another, in a row formula', () => {
    expect(run('0.26 if DIR_IS_T == 1 else 0.21', rowContext({ DIR_IS_T: 1, DIR_IS_C: 0 }))).toBe(0.26);
    expect(run('0.26 if DIR_IS_T == 1 else 0.21', rowContext({ DIR_IS_T: 0, DIR_IS_C: 1 }))).toBe(0.21);
  });

  it('resolves in summary context', () => {
    const context: EvaluationContext = { kind: 'summary', rows: [], env: { DIR_IS_C: 1 }, summary: {}, customFunctions: {} };
    expect(run('DIR_IS_C * 5', context)).toBe(5);
  });

  it('resolves in block context', () => {
    const context: EvaluationContext = { kind: 'block', block: {}, rows: [], env: { DIR_IS_C: 0 }, summary: {}, customFunctions: {} };
    expect(run('DIR_IS_C * 5', context)).toBe(0);
  });

  it('a name missing from the env map is invalid-computation (not a direction of the template)', () => {
    const error = errorOf('DIR_IS_T', rowContext({}));
    expect(error.kind).toBe('invalid-computation');
    expect(error.message).toBe("'DIR_IS_T' is not a direction in this template.");
  });

  it('a column of a section named DIR (legal before 49F) still resolves from the row', () => {
    // Only DIR_IS_ is intercepted. A column key has one underscore, so DIR_T is
    // a column of section DIR, and a record pinned to such a version must keep
    // evaluating exactly as it did.
    expect(run('DIR_T * 2', rowContext({}, { DIR_T: 4 }))).toBe(8);
    expect(errorOf('DIR_Q', rowContext({}, { DIR_T: 4 })).message).toBe("'DIR_Q' is not a known column.");
  });
});

// ── Trace ───────────────────────────────────────────────────────────────────

describe('DIR_IS_* in the Calculation Trace', () => {
  it('shows as a record-level value, the same provenance as REC_* and REPORT_TO_N', () => {
    const trace = traceExpression('DIR_IS_T * REPORT_TO_N', rowContext({ DIR_IS_T: 1, REPORT_TO_N: 1000 }));
    expect(trace.value).toBe(1000);
    const byLabel = Object.fromEntries(trace.inputs.map((n) => [n.label, n]));
    expect(byLabel.DIR_IS_T.provenance).toBe('record-scalar');
    expect(byLabel.DIR_IS_T.value).toBe(1);
  });

  it('a DIR_IS_ name that failed to resolve is still labelled record-level', () => {
    const trace = traceExpression('DIR_IS_T * 2', rowContext({}));
    expect(trace.error?.kind).toBe('invalid-computation');
    const node = trace.inputs.find((n) => n.label === 'DIR_IS_T');
    expect(node?.provenance).toBe('record-scalar');
  });
});

// ── Docs ────────────────────────────────────────────────────────────────────

describe('DIR_PATTERN_DOC', () => {
  it('documents the DIR_IS_{ID} pattern in English and Thai', () => {
    expect(DIR_PATTERN_DOC.pattern).toBe('DIR_IS_{ID}');
    expect(DIR_PATTERN_DOC.summary.en.trim().length).toBeGreaterThan(0);
    expect(DIR_PATTERN_DOC.summary.th.trim().length).toBeGreaterThan(0);
  });
});
