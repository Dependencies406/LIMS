/**
 * Phase 80G — the probed evaluation (V21): which branch outcomes an input set
 * goes through.
 *
 * WHY A SECOND EVALUATION PATH. `evaluateMockup` (recorderTemplateMockup.ts)
 * calls `evaluate` with no probe and parses every expression afresh on each
 * call, so neither its events nor its parse trees can be seen from outside.
 * This file repeats its rows-and-summaries part (:339-528) step for step —
 * the same custom-function bindings, shape, evaluation order, summary order,
 * pre-row fields, blank rows, per-row standards and error resolution — but
 * parses each expression ONCE and evaluates with `evaluateWithProbe`, the same
 * code path as `evaluate` (evaluator.ts:289-306). `evaluateMockup` and the
 * formula module are not changed. If `evaluateMockup` changes, this file does
 * not follow by itself: the Phase 80G tests and the generator's run-time check
 * (`compareWithMockup`) compare the two cell by cell, values and errors, and
 * must fail. Report blocks, text blocks and warnings (:530-633) are not
 * evaluated here and not compared.
 *
 * HOW A BRANCH IS NAMED. Exactly as the 80F inventory names it
 * (calculationInventory.ts): an item key (a function name, 'SUMMARY_<id>' or a
 * column key) and the ternary's 0-based index in walk() pre-order over that
 * item's own parse tree, with the outcome 'true' or 'false'. A branch is
 * identified by its parse-tree NODE OBJECT, never by its position (the outer
 * and inner ternaries of Force M_DT share one position, 80F).
 *
 * HOW AN OUTCOME IS SEEN. The evaluator emits `branch-skipped` with the node it
 * did NOT evaluate, before it evaluates the other side (evaluator.ts:383-391):
 * the `whenFalse` node of a ternary whose condition was true, else its
 * `whenTrue`. The same event is emitted for the short-circuited right side of
 * `and` / `or` (:359, :365); those nodes are not ternary branches and are
 * ignored (V19). `call-entered` / `call-exited` are kept as a stack, so a hit
 * inside a custom function names the function (`viaFunction`), per call.
 *
 * WHAT COUNTS (V27). A cell's hits are kept only when that cell produced a
 * value; when it ends in an error they are discarded.
 *
 * Pure: no Firestore, no React, no dates, no randomness.
 */

import type { RecordRow, RecorderTemplate } from '../../types';
import {
  evaluateWithProbe,
  parseExpression,
  parseFunctionDefinition,
  topologicalSort,
  validateColumnFormulas,
  walk,
  type CellValue,
  type CustomFunctionBinding,
  type EvaluationEvent,
  type ExpressionNode,
  type FormulaValue,
  type TemplateShape,
} from '../../modules/recorder/formula';
import {
  findStandardColumnKey,
  isRowEmpty,
  mergeFailureKind,
  resolveRowFailure,
  resolveSummaryError,
  type MockupCellResult,
  type MockupResult,
} from '../recorderTemplateMockup';
import { customFunctionToSource, preRowSummaryIds, rowVisibleSummaryIds } from '../recorderTemplateValidation';
import { buildStandardVariables } from '../referenceStandardVariables';
import { buildCalculationInventory } from './calculationInventory';
import type { DirectionEvaluationArgs } from './mockupInputSet';

export type BranchOutcome = 'true' | 'false';

export interface BranchHit {
  /** `${itemKey}#${ternaryIndex}:${outcome}`, itemKey as in the 80F inventory. */
  key: string;
  itemKey: string;
  ternaryIndex: number;
  outcome: BranchOutcome;
  /** The column or SUMMARY_<id> whose evaluation took it. */
  cellKey: string;
  /** Index in the rows evaluated; null for a summary field. */
  rowIndex: number | null;
  /** The function the ternary is in, else null. */
  viaFunction: string | null;
}

export interface ProbedResult {
  /** Rows + summary only; blocks {} and no texts / warnings (not compared). */
  result: MockupResult;
  /** Only cells that produced a value (V27); in evaluation order. */
  hits: BranchHit[];
}

type FailureKind = 'awaiting-input' | 'invalid-computation';

/**
 * A branch seen where its tree says it cannot be. Never caught by a cell's own
 * error handling: it must stop the evaluation, not become a cell error.
 */
export class ProbeInconsistencyError extends Error {}

/** Rethrows a probe defect; anything else is the cell's own error, handled as evaluateMockup does. */
function rethrowProbeDefect(error: unknown): void {
  if (error instanceof ProbeInconsistencyError) throw error;
}

/** An expression parsed once: its tree, or the error parsing threw (rethrown where evaluateMockup parses). */
type Parsed = { ast: ExpressionNode; error?: undefined } | { ast?: undefined; error: unknown };

interface TernaryBranch {
  itemKey: string;
  ternaryIndex: number;
  outcome: BranchOutcome;
  /** The function whose body holds the ternary; null for a column or summary field. */
  functionName: string | null;
}

/** Everything about a template that does not depend on the inputs. */
export interface PreparedProbe {
  template: RecorderTemplate;
  /** Evaluates one direction's arguments. */
  evaluate(args: DirectionEvaluationArgs): ProbedResult;
}

// ── Copied private helpers of recorderTemplateMockup.ts (not exported there) ──

/**
 * recorderTemplateMockup.ts:137-149 buildCustomFunctions, copied unchanged.
 * Exported for the generator, which evaluates range-rule expressions with the
 * template's functions bound exactly as here.
 */
export function buildCustomFunctions(template: RecorderTemplate): Record<string, CustomFunctionBinding> {
  const bindings: Record<string, CustomFunctionBinding> = {};
  for (const fn of template.customFunctions) {
    try {
      const def = parseFunctionDefinition(customFunctionToSource(fn));
      bindings[def.name] = { name: def.name, params: def.params, body: def.body };
    } catch {
      // An invalid function body is reported by Verify; the mockup simply
      // cannot call it, and any formula that tries will get "Unknown function".
    }
  }
  return bindings;
}

/** recorderTemplateMockup.ts:151-163 buildShape, copied unchanged. */
function buildShape(template: RecorderTemplate): TemplateShape {
  const columns: string[] = [];
  for (const section of template.sections) {
    for (const column of section.columns) columns.push(`${section.id}_${column.id}`);
  }
  return {
    columns,
    roundCount: template.roundCount,
    summaryFieldIds: template.summaryFields.map((f) => f.id),
    customFunctions: template.customFunctions.map((f) => ({ name: f.name, params: f.params })),
    rowSummaryIds: rowVisibleSummaryIds(template),
  };
}

/** recorderTemplateMockup.ts:165-167 toCellResult, copied unchanged. */
function toCellResult(value: FormulaValue): MockupCellResult {
  return { value };
}

/** recorderTemplateMockup.ts:169-178 toCellError, copied unchanged. */
function toCellError(error: unknown): MockupCellResult {
  if (error && typeof error === 'object' && 'kind' in error && 'message' in error) {
    const e = error as { kind: 'awaiting-input' | 'invalid-computation'; message: string };
    return { value: null, error: { kind: e.kind, message: e.message } };
  }
  return {
    value: null,
    error: { kind: 'invalid-computation', message: error instanceof Error ? error.message : String(error) },
  };
}

/** recorderTemplateMockup.ts:324-337 resolveRowError, copied unchanged. */
function resolveRowError(
  error: unknown,
  column: string,
  sourceByColumn: Map<string, string>,
  failedColumns: Map<string, FailureKind>,
  failedSummaries: Map<string, FailureKind> = new Map(),
): MockupCellResult {
  if (error instanceof Error) {
    const cascade = resolveRowFailure(error.message, column, sourceByColumn, failedColumns, failedSummaries);
    if (cascade) return { value: null, error: cascade };
  }
  return toCellError(error);
}

// ── Branch keys ──

export function branchKey(itemKey: string, ternaryIndex: number, outcome: BranchOutcome): string {
  return `${itemKey}#${ternaryIndex}:${outcome}`;
}

/** Every branch outcome of the template, from the 80F inventory, sorted. */
export function allBranchKeys(template: RecorderTemplate): string[] {
  const keys: string[] = [];
  for (const item of buildCalculationInventory(template).items) {
    for (const ternary of item.ternaries) {
      keys.push(branchKey(item.key, ternary.index, 'true'), branchKey(item.key, ternary.index, 'false'));
    }
  }
  return keys.sort();
}

function parseOnce(source: string): Parsed {
  try {
    return { ast: parseExpression(source) };
  } catch (error) {
    return { error };
  }
}

function astOf(parsed: Parsed): ExpressionNode {
  if (parsed.error !== undefined || !parsed.ast) throw parsed.error;
  return parsed.ast;
}

/**
 * Numbers the ternaries of one item's tree exactly as the inventory does
 * (walk() pre-order, calculationInventory.ts ternariesOf) and records, for each,
 * which skipped node means which outcome.
 */
function mapTernaries(
  ast: ExpressionNode,
  itemKey: string,
  functionName: string | null,
  skipped: Map<ExpressionNode, TernaryBranch>,
): Array<{ index: number; line: number; column: number }> {
  const found: Array<{ index: number; line: number; column: number }> = [];
  walk(ast, (node) => {
    if (node.type !== 'Ternary') return;
    const ternaryIndex = found.length;
    found.push({ index: ternaryIndex, line: node.condition.position.line, column: node.condition.position.column });
    // Skipping whenFalse means the condition was true, and the reverse.
    skipped.set(node.whenFalse, { itemKey, ternaryIndex, outcome: 'true', functionName });
    skipped.set(node.whenTrue, { itemKey, ternaryIndex, outcome: 'false', functionName });
  });
  return found;
}

/**
 * Parses the template once and checks that the branches it can report are
 * exactly the 80F inventory's (same items, same indexes, same condition
 * positions). Throws when they differ: every coverage claim rests on it.
 */
export function prepareProbedEvaluation(template: RecorderTemplate): PreparedProbe {
  // recorderTemplateMockup.ts:349-351
  const customFunctions = buildCustomFunctions(template);
  const shape = buildShape(template);
  const standardColumnKey = findStandardColumnKey(template);

  // :353-359
  const formulaColumns = template.sections.flatMap((section) =>
    section.columns
      .filter((c) => c.type === 'formula' && c.expression)
      .map((c) => ({ column: `${section.id}_${c.id}`, source: c.expression as string })),
  );
  const { evaluationOrder } = validateColumnFormulas(formulaColumns, shape);
  const sourceByColumn = new Map(formulaColumns.map((f) => [f.column, f.source]));

  // Each column expression parsed once (evaluateMockup parses it at :469 per row).
  const columnParsed = new Map<string, Parsed>();
  for (const [column, source] of sourceByColumn) columnParsed.set(column, parseOnce(source));

  // Each summary field parsed once: the FIRST field with an id, as `find` picks it at :401 / :505.
  const summaryParsed = new Map<string, Parsed>();
  for (const field of template.summaryFields) {
    if (!summaryParsed.has(field.id)) summaryParsed.set(field.id, parseOnce(field.expression));
  }

  // :363-381 summary edges, from the same parse (a field that does not parse has none).
  const summaryEdges = new Map<string, string[]>();
  for (const field of template.summaryFields) {
    const deps: string[] = [];
    const parsed = parseOnce(field.expression);
    if (parsed.ast) {
      walk(parsed.ast, (node) => {
        if (node.type === 'Identifier' && node.name.startsWith('SUMMARY_')) {
          const depId = node.name.slice('SUMMARY_'.length);
          if (template.summaryFields.some((f) => f.id === depId)) deps.push(depId);
        }
      });
    }
    summaryEdges.set(field.id, deps);
  }
  const { order: summaryOrder } = topologicalSort(
    template.summaryFields.map((f) => f.id),
    summaryEdges,
  );
  const preRowIds = preRowSummaryIds(template);
  const preRowOrder = preRowIds.length > 0 ? topologicalSort(preRowIds, summaryEdges).order : [];

  // ── The branch map, over the very trees evaluated below ──
  const skipped = new Map<ExpressionNode, TernaryBranch>();
  const probeTernaries = new Map<string, Array<{ index: number; line: number; column: number }>>();
  for (const [name, binding] of Object.entries(customFunctions)) {
    probeTernaries.set(name, mapTernaries(binding.body, name, name, skipped));
  }
  for (const [column, parsed] of columnParsed) {
    if (parsed.ast) probeTernaries.set(column, mapTernaries(parsed.ast, column, null, skipped));
  }
  for (const [fieldId, parsed] of summaryParsed) {
    const key = `SUMMARY_${fieldId}`;
    if (parsed.ast) probeTernaries.set(key, mapTernaries(parsed.ast, key, null, skipped));
  }
  checkAgainstInventory(template, probeTernaries);

  // ── One cell's evaluation with the probe attached ──
  const evaluateCell = (
    ast: () => ExpressionNode,
    context: Parameters<typeof evaluateWithProbe>[1],
    cellKey: string,
    rowIndex: number | null,
  ): { value: FormulaValue; hits: BranchHit[] } => {
    const hits: BranchHit[] = [];
    const calls: string[] = [];
    const probe = {
      onEvent(event: EvaluationEvent): void {
        if (event.type === 'call-entered') {
          calls.push(event.functionName);
        } else if (event.type === 'call-exited') {
          calls.pop();
        } else if (event.type === 'branch-skipped') {
          const branch = skipped.get(event.node);
          if (!branch) return; // the right side of and / or (V19)
          const viaFunction = calls.length > 0 ? calls[calls.length - 1] : null;
          // The node must lie where the stack says: in the function being run,
          // or in the cell's own tree with no call open.
          if (branch.functionName !== null ? viaFunction !== branch.functionName : viaFunction !== null || branch.itemKey !== cellKey) {
            throw new ProbeInconsistencyError(
              `Probe inconsistency: ternary ${branch.itemKey}#${branch.ternaryIndex} seen in ${cellKey} with call stack [${calls.join(', ')}].`,
            );
          }
          hits.push({
            key: branchKey(branch.itemKey, branch.ternaryIndex, branch.outcome),
            itemKey: branch.itemKey,
            ternaryIndex: branch.ternaryIndex,
            outcome: branch.outcome,
            cellKey,
            rowIndex,
            viaFunction,
          });
        }
      },
    };
    const value = evaluateWithProbe(ast(), context, probe);
    return { value, hits };
  };

  const evaluateArgs = (args: DirectionEvaluationArgs): ProbedResult => {
    const { rows: rawRows, env, standards: standardsById } = args;
    const hits: BranchHit[] = [];
    const summaryValues: Record<string, CellValue> = {};
    const summaryResults: Record<string, MockupCellResult> = {};

    // :393-422 pre-row summary fields.
    const preRowResults = new Map<string, MockupCellResult>();
    const rowSummary: Record<string, CellValue> = {};
    const failedSummaries = new Map<string, FailureKind>();
    if (preRowIds.length > 0) {
      const filledRows = rawRows.filter((row) => !isRowEmpty(template, row as RecordRow));
      for (const fieldId of preRowOrder) {
        const parsed = summaryParsed.get(fieldId);
        if (!parsed) continue;
        const label = `SUMMARY_${fieldId}`;
        try {
          const cell = evaluateCell(
            () => astOf(parsed),
            { kind: 'summary', rows: filledRows, env, summary: summaryValues, customFunctions },
            label,
            null,
          );
          summaryValues[label] = cell.value as CellValue;
          rowSummary[label] = cell.value as CellValue;
          preRowResults.set(fieldId, toCellResult(cell.value));
          hits.push(...cell.hits);
        } catch (error) {
          rethrowProbeDefect(error);
          const result = toCellError(error);
          rowSummary[label] = null;
          failedSummaries.set(label, result.error!.kind);
          preRowResults.set(fieldId, result);
        }
      }
    }

    // :424-489 rows.
    const rowDataForSummary: Array<Record<string, CellValue>> = [];
    const failedColumnKinds = new Map<string, FailureKind>();
    const rowResults: Array<Record<string, MockupCellResult>> = rawRows.map((rawRow, rowIndex) => {
      const rowData: Record<string, CellValue> = { ...rawRow };
      const results: Record<string, MockupCellResult> = {};

      const selectedStandardId = standardColumnKey ? rawRow[standardColumnKey] : null;
      const selectedStandard =
        typeof selectedStandardId === 'string' && selectedStandardId ? standardsById[selectedStandardId] : undefined;
      const std = selectedStandard ? buildStandardVariables(selectedStandard) : null;

      for (const key of Object.keys(rawRow)) {
        results[key] = toCellResult(rawRow[key] as FormulaValue);
      }

      if (isRowEmpty(template, rawRow as RecordRow)) {
        for (const column of evaluationOrder) {
          if (sourceByColumn.has(column)) results[column] = { value: null };
        }
        rowDataForSummary.push(rowData);
        return results;
      }

      const failedColumns = new Map<string, FailureKind>();
      for (const column of evaluationOrder) {
        const source = sourceByColumn.get(column);
        if (!source) continue;
        try {
          const cell = evaluateCell(
            () => astOf(columnParsed.get(column)!),
            { kind: 'row', row: rowData, env, std, summary: rowSummary, customFunctions },
            column,
            rowIndex,
          );
          rowData[column] = cell.value as CellValue;
          results[column] = toCellResult(cell.value);
          hits.push(...cell.hits);
        } catch (error) {
          rethrowProbeDefect(error);
          const resolved = resolveRowError(error, column, sourceByColumn, failedColumns, failedSummaries);
          results[column] = resolved;
          failedColumns.set(column, resolved.error!.kind);
        }
      }

      for (const [column, kind] of failedColumns) mergeFailureKind(failedColumnKinds, column, kind);
      rowDataForSummary.push(rowData);
      return results;
    });

    // :495-523 the other summary fields.
    const filledRowData = rowDataForSummary.filter((_, i) => !isRowEmpty(template, rawRows[i] as RecordRow));
    for (const fieldId of summaryOrder) {
      const preRow = preRowResults.get(fieldId);
      if (preRow) {
        summaryResults[fieldId] = preRow;
        continue;
      }
      const parsed = summaryParsed.get(fieldId);
      if (!parsed) continue;
      try {
        const cell = evaluateCell(
          () => astOf(parsed),
          { kind: 'summary', rows: filledRowData, env, summary: summaryValues, customFunctions },
          `SUMMARY_${fieldId}`,
          null,
        );
        summaryValues[`SUMMARY_${fieldId}`] = cell.value as CellValue;
        summaryResults[fieldId] = toCellResult(cell.value);
        hits.push(...cell.hits);
      } catch (error) {
        rethrowProbeDefect(error);
        const label = `SUMMARY_${fieldId}`;
        const resolved = resolveSummaryError(error, label, failedSummaries, failedColumnKinds);
        summaryResults[fieldId] = resolved;
        failedSummaries.set(label, resolved.error!.kind);
      }
    }
    // :524-528
    for (const [fieldId, preRow] of preRowResults) {
      if (!(fieldId in summaryResults)) summaryResults[fieldId] = preRow;
    }

    return { result: { rows: rowResults, summary: summaryResults, blocks: {} }, hits };
  };

  return { template, evaluate: evaluateArgs };
}

/** The probe's branches must be the inventory's: same items, same indexes, same condition positions. */
function checkAgainstInventory(
  template: RecorderTemplate,
  probeTernaries: Map<string, Array<{ index: number; line: number; column: number }>>,
): void {
  const inventory = buildCalculationInventory(template);
  const describe = (map: Map<string, Array<{ index: number; line: number; column: number }>>): string[] => {
    const lines: string[] = [];
    for (const [key, ternaries] of map) {
      for (const t of ternaries) lines.push(`${key}#${t.index}@${t.line}:${t.column}`);
    }
    return lines.sort();
  };
  const fromInventory = new Map(inventory.items.map((item) => [item.key, item.ternaries]));
  const expected = describe(fromInventory);
  const actual = describe(probeTernaries);
  const missing = expected.filter((line) => !actual.includes(line));
  const extra = actual.filter((line) => !expected.includes(line));
  if (missing.length > 0 || extra.length > 0) {
    throw new Error(
      `Probed evaluation of ${template.id}: its branches differ from the 80F inventory. ` +
        `Not reported by the probe: ${missing.join(', ') || 'none'}. Not in the inventory: ${extra.join(', ') || 'none'}.`,
    );
  }
}

/** One direction, probed. Parses the template once per call; use prepareProbedEvaluation to reuse it. */
export function probedEvaluate(template: RecorderTemplate, args: DirectionEvaluationArgs): ProbedResult {
  return prepareProbedEvaluation(template).evaluate(args);
}

function sameCell(a: MockupCellResult | undefined, b: MockupCellResult | undefined): boolean {
  if (!a || !b) return a === b;
  const keysA = Object.keys(a).sort().join(',');
  const keysB = Object.keys(b).sort().join(',');
  if (keysA !== keysB || !Object.is(a.value, b.value)) return false;
  if (!a.error || !b.error) return a.error === b.error;
  return a.error.kind === b.error.kind && a.error.message === b.error.message;
}

function describeCell(cell: MockupCellResult | undefined): string {
  if (!cell) return 'absent';
  return cell.error ? `error ${cell.error.kind}: ${cell.error.message}` : `value ${String(cell.value)}`;
}

/**
 * Every difference between the probed result and evaluateMockup's, rows and
 * summary, cell by cell (value by Object.is, error kind and message). Empty
 * when they are equal.
 */
export function compareWithMockup(probed: MockupResult, mockup: MockupResult): string[] {
  const differences: string[] = [];
  if (probed.rows.length !== mockup.rows.length) {
    differences.push(`rows: ${probed.rows.length} probed, ${mockup.rows.length} evaluateMockup`);
  }
  const rowCount = Math.min(probed.rows.length, mockup.rows.length);
  for (let i = 0; i < rowCount; i++) {
    const keys = [...new Set([...Object.keys(probed.rows[i]), ...Object.keys(mockup.rows[i])])].sort();
    for (const key of keys) {
      const a = probed.rows[i][key];
      const b = mockup.rows[i][key];
      if (!sameCell(a, b)) differences.push(`row ${i} ${key}: probed ${describeCell(a)}, evaluateMockup ${describeCell(b)}`);
    }
  }
  const summaryKeys = [...new Set([...Object.keys(probed.summary), ...Object.keys(mockup.summary)])].sort();
  for (const key of summaryKeys) {
    const a = probed.summary[key];
    const b = mockup.summary[key];
    if (!sameCell(a, b)) differences.push(`summary ${key}: probed ${describeCell(a)}, evaluateMockup ${describeCell(b)}`);
  }
  return differences;
}
