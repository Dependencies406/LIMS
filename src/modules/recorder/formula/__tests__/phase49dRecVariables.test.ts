/**
 * phase49dRecVariables.test.ts
 *
 * Phase 49D, inside the formula module: REC_<ID> — a record-input checkbox,
 * 1 ticked and 0 not.
 *   - validated against the template's checkbox ids (TemplateShape.recordCheckboxIds)
 *   - REC_ is a reserved prefix for custom function names and parameters
 *   - resolved from the env map in row, summary and block context
 *   - traced as a record-level value, like UUC_* and REPORT_TO_N
 *   - the generic REC_{ID} doc entry exists in both languages
 */

import { describe, it, expect } from 'vitest';
import { parseExpression } from '../parser';
import { evaluate, type EvaluationContext } from '../evaluator';
import { FormulaEvaluationError } from '../errors';
import { validateCustomFunctions, validateExpression, type TemplateShape } from '../validator';
import { REC_PATTERN_DOC } from '../variableDocs';
import { traceExpression } from '../trace';

const SHAPE: TemplateShape = {
  columns: ['CAL_NOM'],
  roundCount: 1,
  summaryFieldIds: [],
  customFunctions: [],
  recordCheckboxIds: ['INSP1', 'REV'],
};

function rowContext(env: EvaluationContext['env'] = {}): EvaluationContext {
  return { kind: 'row', row: {}, env, std: null, customFunctions: {} };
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

// ── Validation ──────────────────────────────────────────────────────────────

describe('REC_* validation', () => {
  for (const context of ['row', 'summary', 'block'] as const) {
    it(`REC_REV is valid in ${context} context when REV is a checkbox`, () => {
      const result = validateExpression('"-" if REC_REV == 0 else 1', {
        context,
        template: { ...SHAPE, blockColumns: [] },
      });
      expect(result.issues).toEqual([]);
    });
  }

  it('an id the template does not define is a validation issue', () => {
    const result = validateExpression('REC_FOO * 2', { context: 'row', template: SHAPE });
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].message).toContain("'REC_FOO' is not a record-input checkbox in this template.");
  });

  it('a TEXT field id is a validation issue (text fields are not formula values)', () => {
    // NOTE is a text field in the template, so it is not in recordCheckboxIds.
    const result = validateExpression('REC_NOTE', { context: 'row', template: SHAPE });
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].message).toContain("'REC_NOTE' is not a record-input checkbox");
  });

  it('suggests the closest checkbox for a near miss', () => {
    const result = validateExpression('REC_REVV', { context: 'row', template: SHAPE });
    expect(result.issues[0].message).toContain("Did you mean 'REC_REV'?");
  });

  it('a template authored before 49D (no recordCheckboxIds) accepts no REC_ name', () => {
    const { recordCheckboxIds: _ids, ...oldShape } = SHAPE;
    const result = validateExpression('REC_REV', { context: 'row', template: oldShape });
    expect(result.issues).toHaveLength(1);
  });

  it('REC_ is a reserved prefix for custom function names and parameters', () => {
    const fnResult = validateCustomFunctions(['def REC_X(a):\n    return a'], SHAPE);
    expect(fnResult.issues.map((i) => i.message)).toContain("A custom function name cannot begin with 'REC_'.");

    const paramResult = validateCustomFunctions(['def f(REC_A):\n    return REC_A'], SHAPE);
    expect(paramResult.issues.map((i) => i.message)).toContain("A parameter name cannot begin with 'REC_'.");
  });

  it('a custom function body cannot read REC_ directly', () => {
    const result = validateCustomFunctions(['def f(a):\n    return a * REC_REV'], SHAPE);
    expect(result.issues.map((i) => i.message)).toContain(
      "A custom function cannot use 'REC_REV' directly. Pass it in as a parameter instead.",
    );
  });
});

// ── Evaluation ──────────────────────────────────────────────────────────────

describe('REC_* evaluation', () => {
  it('"-" if REC_REV == 0 else 1 gives "-" when unticked and 1 when ticked', () => {
    expect(run('"-" if REC_REV == 0 else 1', rowContext({ REC_REV: 0 }))).toBe('-');
    expect(run('"-" if REC_REV == 0 else 1', rowContext({ REC_REV: 1 }))).toBe(1);
  });

  it('resolves in summary context', () => {
    const context: EvaluationContext = { kind: 'summary', rows: [], env: { REC_REV: 1 }, summary: {}, customFunctions: {} };
    expect(run('REC_REV * 5', context)).toBe(5);
  });

  it('resolves in block context', () => {
    const context: EvaluationContext = { kind: 'block', block: {}, rows: [], env: { REC_REV: 0 }, summary: {}, customFunctions: {} };
    expect(run('REC_REV * 5', context)).toBe(0);
  });

  it('a name missing from the env map is invalid-computation (not a template checkbox)', () => {
    const error = errorOf('REC_REV', rowContext({}));
    expect(error.kind).toBe('invalid-computation');
    expect(error.message).toContain("'REC_REV' is not a record-input checkbox in this template.");
  });
});

// ── Trace ───────────────────────────────────────────────────────────────────

describe('REC_* in the Calculation Trace', () => {
  it('shows as a record-level value, the same provenance as UUC_* and REPORT_TO_N', () => {
    const trace = traceExpression('REC_REV * REPORT_TO_N', rowContext({ REC_REV: 1, REPORT_TO_N: 1000 }));
    expect(trace.value).toBe(1000);
    const byLabel = Object.fromEntries(trace.inputs.map((n) => [n.label, n]));
    expect(byLabel.REC_REV.provenance).toBe('record-scalar');
    expect(byLabel.REC_REV.value).toBe(1);
  });

  it('a REC_ name that failed to resolve is still labelled record-level', () => {
    const trace = traceExpression('REC_REV * 2', rowContext({}));
    expect(trace.error?.kind).toBe('invalid-computation');
    const node = trace.inputs.find((n) => n.label === 'REC_REV');
    expect(node?.provenance).toBe('record-scalar');
  });
});

// ── Docs ────────────────────────────────────────────────────────────────────

describe('REC_PATTERN_DOC', () => {
  it('documents the REC_{ID} pattern in English and Thai', () => {
    expect(REC_PATTERN_DOC.pattern).toBe('REC_{ID}');
    expect(REC_PATTERN_DOC.summary.en.trim().length).toBeGreaterThan(0);
    expect(REC_PATTERN_DOC.summary.th.trim().length).toBeGreaterThan(0);
  });
});
