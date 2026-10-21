/**
 * phase49bBuiltinsAndUuc.test.ts
 *
 * Phase 49B, inside the formula module:
 *   - LOG10 and INT, matched to Excel, including the significant-figure
 *     pattern ROUND(x, 1-INT(LOG10(ABS(x)))) the Force certificate uses for U
 *   - UUC_RES / UUC_TO_N as record-scoped names: validated, resolved from the
 *     env map in every context, null -> awaiting-input, traced as record-level
 *   - every documented builtin example evaluates to its stated result (the
 *     existing builtinDocs test only PARSES them)
 */

import { describe, it, expect } from 'vitest';
import { parseExpression } from '../parser';
import { evaluate, type EvaluationContext } from '../evaluator';
import { FormulaEvaluationError } from '../errors';
import { callBuiltin } from '../builtins';
import { BUILTIN_DOCS } from '../builtinDocs';
import { UUC_VARIABLES, validateCustomFunctions, validateExpression, type TemplateShape } from '../validator';
import { UUC_DOCS } from '../variableDocs';
import { traceExpression } from '../trace';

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

const SHAPE: TemplateShape = {
  columns: ['CAL_NOM', 'CAL_IND'],
  roundCount: 1,
  summaryFieldIds: [],
  customFunctions: [],
};

// ── LOG10 ───────────────────────────────────────────────────────────────────

describe('LOG10', () => {
  it('LOG10(100) = 2', () => {
    expect(run('LOG10(100)')).toBe(2);
  });

  it('is exact at powers of ten either side of 1, which INT(LOG10(x)) depends on', () => {
    expect(run('LOG10(1000)')).toBe(3);
    expect(run('LOG10(1)')).toBe(0);
    expect(run('LOG10(0.1)')).toBe(-1);
    expect(run('LOG10(0.001)')).toBe(-3);
  });

  it('LOG10(0) is an invalid-computation error, not -Infinity', () => {
    expect(errorOf('LOG10(0)').kind).toBe('invalid-computation');
    expect(() => callBuiltin('LOG10', [0])).toThrow(FormulaEvaluationError);
  });

  it('LOG10(-1) is an invalid-computation error, not NaN', () => {
    expect(errorOf('LOG10(-1)').kind).toBe('invalid-computation');
  });

  it('takes exactly one argument', () => {
    expect(validateExpression('LOG10(1, 2)', { context: 'row', template: SHAPE }).issues).toHaveLength(1);
  });
});

// ── INT ─────────────────────────────────────────────────────────────────────

describe('INT (Excel: rounds down toward minus infinity)', () => {
  it('INT(-0.3) = -1', () => {
    expect(run('INT(-0.3)')).toBe(-1);
  });

  it('INT(2.7) = 2', () => {
    expect(run('INT(2.7)')).toBe(2);
  });

  it('differs from TRUNC for a negative non-integer', () => {
    // TRUNC of a small negative is -0 (existing behaviour); `== 0` compares by
    // value, which is what the -1 vs 0 difference is about.
    expect(run('TRUNC(-0.3)') === 0).toBe(true);
    expect(run('INT(LOG10(0.61))')).toBe(-1);
    expect(run('TRUNC(LOG10(0.61))') === 0).toBe(true);
  });

  it('leaves whole numbers unchanged', () => {
    expect(run('INT(-2)')).toBe(-2);
    expect(run('INT(3)')).toBe(3);
  });
});

// ── Significant figures: ROUND(x, 1-INT(LOG10(ABS(x)))) ─────────────────────

describe('2-significant-figure rounding, as on the Force certificate', () => {
  const sigFig = (x: string) => `ROUND(${x}, 1-INT(LOG10(ABS(${x}))))`;

  it('0.6123 -> 0.61', () => {
    expect(run(sigFig('0.6123'))).toBe(0.61);
  });

  it('2.675 -> 2.7', () => {
    expect(run(sigFig('2.675'))).toBe(2.7);
  });

  it('0.0456 -> 0.046', () => {
    expect(run(sigFig('0.0456'))).toBe(0.046);
  });

  it('works for a negative value too, through ABS', () => {
    expect(run(sigFig('-0.6123'))).toBe(-0.61);
  });

  it('works above 10, with a negative ROUND decimal count', () => {
    expect(run(sigFig('1234'))).toBe(1200);
  });
});

// ── Every builtin doc example evaluates to its stated result ────────────────

describe('LOG10 and INT doc examples evaluate to their stated results', () => {
  for (const name of ['LOG10', 'INT']) {
    for (const example of BUILTIN_DOCS[name].examples) {
      it(`${name}: ${example.formula} = ${example.result}`, () => {
        expect(run(example.formula)).toBe(Number(example.result));
      });
    }
  }

  it('the significant-figure pattern is one of the documented examples', () => {
    expect(BUILTIN_DOCS.LOG10.examples.map((e) => e.formula)).toContain(
      'ROUND(0.6123, 1-INT(LOG10(ABS(0.6123))))',
    );
  });
});

// ── UUC_RES / UUC_TO_N: validation ──────────────────────────────────────────

describe('UUC_* validation', () => {
  it('declares exactly UUC_RES and UUC_TO_N', () => {
    expect([...UUC_VARIABLES].sort()).toEqual(['UUC_RES', 'UUC_TO_N']);
  });

  for (const context of ['row', 'summary', 'block'] as const) {
    it(`UUC_RES * UUC_TO_N is valid in ${context} context`, () => {
      const result = validateExpression('UUC_RES * UUC_TO_N', { context, template: { ...SHAPE, blockColumns: [] } });
      expect(result.issues).toEqual([]);
    });
  }

  it('an unknown name such as UUC_FOO is a validation issue', () => {
    const result = validateExpression('UUC_FOO * 2', { context: 'row', template: SHAPE });
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].message).toContain("'UUC_FOO' is not a valid unit-under-calibration value.");
  });

  it('suggests the closest valid name for a typo', () => {
    const result = validateExpression('UUC_RESS', { context: 'row', template: SHAPE });
    expect(result.issues[0].message).toContain("Did you mean 'UUC_RES'?");
  });

  it('UUC_ is a reserved prefix for custom function names and parameters', () => {
    const fnResult = validateCustomFunctions(['def UUC_X(a):\n    return a'], SHAPE);
    expect(fnResult.issues.map((i) => i.message)).toContain("A custom function name cannot begin with 'UUC_'.");

    const paramResult = validateCustomFunctions(['def f(UUC_A):\n    return UUC_A'], SHAPE);
    expect(paramResult.issues.map((i) => i.message)).toContain("A parameter name cannot begin with 'UUC_'.");
  });
});

// ── UUC_RES / UUC_TO_N: evaluation ──────────────────────────────────────────

describe('UUC_* evaluation', () => {
  const filled = { UUC_RES: 0.01, UUC_TO_N: 1000 };

  it('resolves from the env map in row context', () => {
    expect(run('UUC_RES * UUC_TO_N', rowContext(filled))).toBe(10);
  });

  it('resolves from the env map in summary context', () => {
    const context: EvaluationContext = { kind: 'summary', rows: [], env: filled, summary: {}, customFunctions: {} };
    expect(run('UUC_RES * UUC_TO_N', context)).toBe(10);
  });

  it('resolves from the env map in block context', () => {
    const context: EvaluationContext = { kind: 'block', block: {}, rows: [], env: filled, summary: {}, customFunctions: {} };
    expect(run('UUC_RES * UUC_TO_N', context)).toBe(10);
  });

  it('a null UUC_RES is awaiting-input, never 0', () => {
    expect(errorOf('UUC_RES * UUC_TO_N', rowContext({ UUC_RES: null, UUC_TO_N: 1000 })).kind).toBe('awaiting-input');
  });

  it('a null UUC_TO_N is awaiting-input, never 1', () => {
    expect(errorOf('UUC_RES * UUC_TO_N', rowContext({ UUC_RES: 0.01, UUC_TO_N: null })).kind).toBe('awaiting-input');
  });

  it('a name missing from the env map entirely is invalid-computation, like REPORT_TO_N', () => {
    expect(errorOf('UUC_RES', rowContext({})).kind).toBe('invalid-computation');
  });
});

// ── UUC_RES / UUC_TO_N: trace ───────────────────────────────────────────────

describe('UUC_* in the Calculation Trace', () => {
  it('shows both as record-level values, the same provenance as REPORT_TO_N', () => {
    const trace = traceExpression('UUC_RES * UUC_TO_N / REPORT_TO_N', rowContext({ UUC_RES: 0.01, UUC_TO_N: 1000, REPORT_TO_N: 1 }));
    expect(trace.value).toBe(10);
    const byLabel = Object.fromEntries(trace.inputs.map((n) => [n.label, n]));
    expect(byLabel.UUC_RES.provenance).toBe('record-scalar');
    expect(byLabel.UUC_RES.value).toBe(0.01);
    expect(byLabel.UUC_TO_N.provenance).toBe('record-scalar');
    expect(byLabel.REPORT_TO_N.provenance).toBe('record-scalar');
  });

  it('a null UUC_RES traces as a record-level value carrying awaiting-input', () => {
    const trace = traceExpression('UUC_RES * 2', rowContext({ UUC_RES: null }));
    expect(trace.error?.kind).toBe('awaiting-input');
    const node = trace.inputs.find((n) => n.label === 'UUC_RES');
    expect(node?.provenance).toBe('record-scalar');
    expect(node?.error?.kind).toBe('awaiting-input');
  });
});

// ── UUC_DOCS ────────────────────────────────────────────────────────────────

describe('UUC_DOCS matches UUC_VARIABLES exactly', () => {
  it('every UUC variable has a doc entry, and every entry names a real variable', () => {
    expect(Object.keys(UUC_DOCS).sort()).toEqual([...UUC_VARIABLES].sort());
  });

  for (const [name, doc] of Object.entries(UUC_DOCS)) {
    it(`${name} is record-scoped, bilingual, and its example parses`, () => {
      expect(doc.scope).toBe('record');
      expect(doc.summary.en.trim()).not.toBe('');
      expect(doc.summary.th.trim()).not.toBe('');
      if (doc.example) {
        expect(() => parseExpression(doc.example!.formula)).not.toThrow();
        if (doc.example.note) {
          expect(doc.example.note.en.trim()).not.toBe('');
          expect(doc.example.note.th.trim()).not.toBe('');
        }
      }
    });
  }
});
