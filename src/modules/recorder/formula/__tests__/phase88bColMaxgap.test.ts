/**
 * phase88bColMaxgap.test.ts
 *
 * Phase 88B — the column aggregate col_maxgap: the largest difference between
 * neighbouring values of one column after sorting ascending (spec X21: the
 * largest gap between neighbouring nominal points of a range).
 *
 * Every outcome other than the gap itself is copied from an existing
 * aggregate, and the tests below compare against that aggregate directly
 * rather than restating its message:
 *   - an empty cell in a filled row, zero rows, a text value: as col_max
 *     (owner ruling 2026-11-29: empties are NOT skipped, exactly as col_max);
 *   - fewer than 2 values: as col_stdev.
 * A wholly blank row is dropped before summaries by the record page
 * (`isRowEmpty`), for col_maxgap as for every aggregate (test 3b).
 */

import { describe, it, expect } from 'vitest';
import { parseExpression } from '../parser';
import { evaluate } from '../evaluator';
import { traceExpression, type ComputedTraceNode } from '../trace';
import type { CellValue, CustomFunctionBinding, FormulaValue } from '../evaluator';
import { FormulaEvaluationError } from '../errors';
import { validateCustomFunctions, validateExpression, type TemplateShape } from '../validator';
import { evaluateMockup } from '../../../../services/recorderTemplateMockup';
import { preRowSummaryIds, rowVisibleSummaryIds } from '../../../../services/recorderTemplateValidation';
import type { RecordColumn, RecorderTemplate, SummaryField } from '../../../../types';

// ── Helpers (same entry points as evaluator.test.ts / validator.test.ts) ────

function evalSummary(
  source: string,
  rows: Array<Record<string, CellValue>>,
  customFunctions: Record<string, CustomFunctionBinding> = {},
): FormulaValue {
  return evaluate(parseExpression(source), { kind: 'summary', rows, env: {}, summary: {}, customFunctions });
}

function errorFrom(run: () => unknown): FormulaEvaluationError {
  try {
    run();
  } catch (error) {
    if (error instanceof FormulaEvaluationError) return error;
    throw error;
  }
  throw new Error('Expected an evaluation error, but none was raised.');
}

/** The other aggregate's error, with its name swapped for col_maxgap. */
function sameErrorAs(other: string, rows: Array<Record<string, CellValue>>) {
  const theirs = errorFrom(() => evalSummary(`${other}(M_NOM)`, rows));
  const ours = errorFrom(() => evalSummary('col_maxgap(M_NOM)', rows));
  expect(ours.kind).toBe(theirs.kind);
  expect(ours.message).toBe(theirs.message.split(other).join('col_maxgap'));
  return ours;
}

const nominals = (...values: CellValue[]) => values.map((v) => ({ M_NOM: v }));

const shape: TemplateShape = {
  columns: ['M_NOM', 'M_X'],
  roundCount: 1,
  summaryFieldIds: ['GAP'],
  customFunctions: [],
};

function messages(source: string, context: 'row' | 'summary'): string[] {
  return validateExpression(source, { context, template: shape }).issues.map((i) => i.message);
}

function functionMessages(source: string): string[] {
  return validateCustomFunctions([source], {
    columns: shape.columns,
    roundCount: shape.roundCount,
    summaryFieldIds: shape.summaryFieldIds,
  }).issues.map((i) => i.message);
}

const NOM: RecordColumn = { id: 'NOM', label: 'Nominal', order: 0, type: 'number' };
const X: RecordColumn = { id: 'X', label: 'Reading', order: 1, type: 'number' };

function template(columns: RecordColumn[], summaryFields: SummaryField[]): RecorderTemplate {
  return {
    id: 'tpl88b',
    name: 'Phase 88B',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 3,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['T'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [{ id: 'M', label: 'Points', order: 0, columns }],
    summaryFields,
    customFunctions: [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
  };
}

function field(id: string, expression: string, extra: Partial<SummaryField> = {}): SummaryField {
  return { id, label: id, type: 'number', expression, ...extra };
}

// ── The gap ──────────────────────────────────────────────────────────────────

describe('Phase 88B — col_maxgap values', () => {
  it('1. 50,100,200,300,400,500,600,700 gives 100', () => {
    expect(evalSummary('col_maxgap(M_NOM)', nominals(50, 100, 200, 300, 400, 500, 600, 700))).toBe(100);
  });

  it('2. row order does not matter: 700, 50, 300, 100 gives 400', () => {
    expect(evalSummary('col_maxgap(M_NOM)', nominals(700, 50, 300, 100))).toBe(400);
  });

  it('3a. an empty cell in a filled row waits for input, exactly as col_max (owner ruling)', () => {
    const rows = [{ M_NOM: 50, M_X: 1 }, { M_NOM: null, M_X: 2 }, { M_NOM: 100, M_X: 3 }, { M_NOM: 400, M_X: 4 }];
    const err = errorFrom(() => evalSummary('col_maxgap(M_NOM)', rows));
    const max = errorFrom(() => evalSummary('col_max(M_NOM)', rows));
    expect(err.kind).toBe('awaiting-input');
    expect(err.kind).toBe(max.kind);
    expect(err.message).toBe(max.message);
  });

  it('3b. a wholly blank row on the record page is skipped: 50, (blank row), 100, 400 gives 300', () => {
    const t = template([NOM, X], [field('GAP', 'col_maxgap(M_NOM)'), field('MAX', 'col_max(M_NOM)')]);
    const result = evaluateMockup(t, [{ M_NOM: 50 }, {}, { M_NOM: 100 }, { M_NOM: 400 }], {});
    expect(result.summary.GAP).toEqual({ value: 300 });
    expect(result.summary.MAX).toEqual({ value: 400 });
  });

  it('4. duplicates: 10,10,20 gives 10; 5,5 gives 0; -5,0,10 gives 10', () => {
    expect(evalSummary('col_maxgap(M_NOM)', nominals(10, 10, 20))).toBe(10);
    expect(evalSummary('col_maxgap(M_NOM)', nominals(5, 5))).toBe(0);
    expect(evalSummary('col_maxgap(M_NOM)', nominals(-5, 0, 10))).toBe(10);
  });

  it('5. unrounded (ADR-011): 1.0004, 1.0012, 1.0030 gives 0.0018', () => {
    expect(evalSummary('col_maxgap(M_NOM)', nominals(1.0004, 1.0012, 1.003))).toBeCloseTo(0.0018, 12);
  });
});

// ── Copied outcomes ─────────────────────────────────────────────────────────

describe('Phase 88B — col_maxgap copies the existing outcomes', () => {
  it('6a. one value: the same outcome as col_stdev', () => {
    const err = sameErrorAs('col_stdev', nominals(50));
    expect(err.kind).toBe('invalid-computation');
    expect(err.message).toBe('col_maxgap needs at least 2 rows.');
  });

  it('6b. zero values: the same outcome as col_stdev', () => {
    const err = sameErrorAs('col_stdev', []);
    expect(err.kind).toBe('awaiting-input');
  });

  it('7. a non-number value: the same outcome as col_max', () => {
    const err = sameErrorAs('col_max', nominals(50, 'abc', 100));
    expect(err.kind).toBe('invalid-computation');
  });
});

// ── Validator ───────────────────────────────────────────────────────────────

describe('Phase 88B — col_maxgap follows every col_* rule in the validator', () => {
  const swap = (list: string[]) => list.map((m) => m.split('col_max(').join('col_maxgap(').split("'col_max'").join("'col_maxgap'"));

  it('8a. an expression argument is refused as col_max is', () => {
    const max = messages('col_max(M_X * 2)', 'summary');
    const gap = messages('col_maxgap(M_X * 2)', 'summary');
    expect(max.length).toBeGreaterThan(0);
    expect(gap).toEqual(max.map((m) => m.split('col_max').join('col_maxgap')));
  });

  it('8b. in a column formula: refused with the same message as col_max', () => {
    const max = messages('col_max(M_X)', 'row');
    const gap = messages('col_maxgap(M_X)', 'row');
    expect(max).toEqual(['Column aggregates can only be used in summary fields and report blocks, not in column formulas.']);
    expect(gap).toEqual(max);
  });

  it('8c. inside a custom function body: refused as col_max is', () => {
    const max = functionMessages('def f(a):\n    return a + col_max(M_X)');
    const gap = functionMessages('def f(a):\n    return a + col_maxgap(M_X)');
    expect(max.length).toBeGreaterThan(0);
    expect(gap).toEqual(swap(max));
  });

  it('8d. a custom function named col_maxgap is refused', () => {
    expect(functionMessages('def col_maxgap(x):\n    return x')).toContain(
      "'col_maxgap' is a column aggregate name and cannot be reused.",
    );
  });

  it('a bare column in a summary field is accepted', () => {
    expect(messages('col_maxgap(M_NOM)', 'summary')).toEqual([]);
  });
});

// ── Directions, the X21 warning shape, pre-row fields ───────────────────────

describe('Phase 88B — col_maxgap in a record', () => {
  it('9. two directions with different nominals: each direction has its own gap', () => {
    // Each direction is evaluated over its own rows (calibrationRecordService
    // calls evaluateMockup once per direction), so this is that call twice.
    const t = template([NOM, X], [field('GAP', 'col_maxgap(M_NOM)')]);
    const increasing = evaluateMockup(t, nominals(50, 100, 200, 400), {});
    const decreasing = evaluateMockup(t, nominals(700, 500, 100), {});
    expect(increasing.summary.GAP).toEqual({ value: 200 });
    expect(decreasing.summary.GAP).toEqual({ value: 400 });
  });

  it('10. X21 warning shape: spec nominals 50..700 give 0; 50, 100, 700 give 1', () => {
    const expression = '1 if col_maxgap(M_NOM) > (col_max(M_NOM) - col_min(M_NOM)) / 3 else 0';
    const t = template([NOM, X], [field('GAPWARN', expression, { warning: 'Points are spread unevenly.' })]);

    const even = evaluateMockup(t, nominals(50, 100, 200, 300, 400, 500, 600, 700), {});
    expect(even.summary.GAPWARN).toEqual({ value: 0 });
    expect(even.warnings?.GAPWARN).toBeUndefined();

    const uneven = evaluateMockup(t, nominals(50, 100, 700), {});
    expect(uneven.summary.GAPWARN).toEqual({ value: 1 });
    expect(uneven.warnings?.GAPWARN).toBeDefined();
  });

  it('11. a pre-row summary over a typed column: allowed for col_maxgap exactly as for col_max', () => {
    const reader: RecordColumn = { id: 'R', label: 'r', order: 2, type: 'formula', expression: 'M_X / SUMMARY_S' };
    const withMax = template([NOM, X, reader], [field('S', 'col_max(M_NOM)')]);
    const withGap = template([NOM, X, reader], [field('S', 'col_maxgap(M_NOM)')]);
    expect(rowVisibleSummaryIds(withMax)).toEqual(['S']);
    expect(preRowSummaryIds(withMax)).toEqual(['S']);
    expect(rowVisibleSummaryIds(withGap)).toEqual(rowVisibleSummaryIds(withMax));
    expect(preRowSummaryIds(withGap)).toEqual(preRowSummaryIds(withMax));
  });
});

// ── Trace input order ───────────────────────────────────────────────────────

describe('Phase 88B — the trace shows the values in row order', () => {
  it('sorting is on a copy: the trace inputs stay 700, 50, 300, 100', () => {
    const rows = nominals(700, 50, 300, 100);
    const node = traceExpression('col_maxgap(M_NOM)', {
      kind: 'summary', rows, env: {}, summary: {}, customFunctions: {},
    }) as ComputedTraceNode;
    expect(node.origin).toEqual({ kind: 'column-aggregate', functionName: 'col_maxgap', column: 'M_NOM', rowCount: 4 });
    expect(node.inputs.map((n) => n.value)).toEqual([700, 50, 300, 100]);
    expect(node.value).toBe(400);
  });
});
