/**
 * recordCalculationTrace.ts
 *
 * Phase 33 Task 2 — traces a WHOLE record, splicing cross-column references
 * so a reviewer can follow a calculation from a printed cell all the way
 * down to entered/environment/reference-standard/template-constant leaves,
 * instead of stopping at "this came from another formula column."
 *
 * ── Placement (Task 2 requirement 1) ────────────────────────────────────────
 *
 * Lives in `services/`, NOT in `modules/recorder/formula/`. This is the same
 * placement `recorderTemplateMockup.ts` and `recordRecalculation.ts` already
 * use for the SAME reason: ADR-015 D1's separation rule is directional —
 * "the formula engine, the validator, the evaluator and the recalculation
 * services do not know conversion [or anything else outside evaluation]
 * exists" — and the enforced direction is services -> formula, never the
 * reverse (`columnConversionIsolation.test.ts` asserts this structurally for
 * the evaluation-path file list). This file imports ONLY the formula
 * module's public API (`traceExpression`, `TraceOptions`, `TraceNode`, ...)
 * and the record/template types; the formula module gains no new import at
 * all from this phase, which is what keeps the rule intact. Putting the
 * splicer INSIDE trace.ts, by contrast, would need it to know about
 * `RecorderTemplate`/`CalibrationRecord` shapes — exactly the kind of
 * knowledge ADR-015 D1 keeps out of the evaluation path.
 *
 * ── Why NOT reuse evaluateMockup's loop body directly ───────────────────────
 *
 * `evaluateMockup` (recorderTemplateMockup.ts) is live, tested code driving
 * real recalculation (`useLiveRecalculation` on every keystroke). This phase
 * must not change any computed value, so rather than editing that function
 * to optionally emit traces (a behaviour change to a hot, already-correct
 * path, for no benefit to the paths that don't need tracing), this file
 * mirrors its STRUCTURE — same evaluation order via `validateColumnFormulas`,
 * same summary topological sort, same standard-variable resolution — calling
 * `traceExpression` instead of `evaluate`. Both call the exact same
 * `evaluationOrder`/`topologicalSort`/`buildStandardVariables` PUBLIC
 * functions, so the two can never silently diverge on WHICH order things
 * evaluate in, even though the loop bodies are separate.
 *
 * ── Shared subexpressions (requirement 3) ───────────────────────────────────
 *
 * Each formula column, and each summary field, is traced via `traceExpression`
 * EXACTLY ONCE per record (once per row, for row-scoped columns) and memoized.
 * A second column referencing it gets the SAME already-built subtree spliced
 * in — not a second `traceExpression` call — so tracing cost scales with the
 * number of formula columns/fields, not with how many other formulas
 * reference them. The two reference sites end up as two separate JS objects
 * (a shallow copy, so each keeps its own `parameter`/binding context), but
 * with IDENTICAL content — expandable from either place with the same result.
 *
 * ── Cycles (requirement 2) ───────────────────────────────────────────────────
 *
 * `validateColumnFormulas`'s `evaluationOrder` is already a PARTIAL order
 * when a cycle exists (confirmed by reading `topologicalSort`: it stops
 * appending to `order` at the point a cycle is detected) — so a formula
 * column caught in a cycle is simply ABSENT from `evaluationOrder`, and
 * `evaluateMockup` itself already never evaluates it, by construction, no
 * hang either way. What that leaves silently missing is a VISIBLE node for
 * the reader — this file closes that gap explicitly: every formula column
 * NOT reached by `evaluationOrder` gets an explicit, clearly-marked node
 * (`invalid-computation`, naming it as part of a circular reference) instead
 * of being absent from the trace.
 *
 * On top of that structural protection, `spliceNode` ALSO carries its own
 * `visiting` set and a `MAX_SPLICE_DEPTH` guard, per the prompt's explicit
 * requirement. In normal operation neither ever fires — attaching an
 * already-fully-built dependency is O(1) reference reuse, not further
 * recursion, precisely because evaluation order guarantees the dependency
 * was completed first. They exist as a backstop for a pinned snapshot
 * validated by an older validator version that might not have caught
 * everything `topologicalSort` catches today.
 *
 * ── Phase 49L ─────────────────────────────────────────────────────────────────
 *
 * A row node gets the cells' cascade rule (`resolveRowFailure`), so its kind
 * and message are the grid cell's. A blank row (`isRowEmpty`) is not traced:
 * each of its cells says "This row has no data yet.". Every failed row cell
 * and summary field carries `rootCause` — the inputs actually missing, in the
 * technician's words, or the columns whose own formula failed (see "Root
 * causes" below). None of this changes a value.
 */

import type {
  CellValue,
  ComputedTraceNode,
  FormulaValue,
  TraceNode,
  TraceOptions,
  TraceStandardIdentity,
} from '../modules/recorder/formula';
import {
  parseExpression,
  parseFunctionDefinition,
  topologicalSort,
  traceExpression,
  validateColumnFormulas,
  walk,
  type CustomFunctionBinding,
  type TemplateShape,
} from '../modules/recorder/formula';
import type {
  ConversionEquation,
  EquipmentRecord,
  RecordRow,
  RecorderTemplate,
  ReferenceStandardSnapshot,
} from '../types';
import { customFunctionToSource, preRowSummaryIds, rowVisibleSummaryIds } from './recorderTemplateValidation';
import {
  isRecordStandardName,
  parseRecordStandardName,
  recordStandardLabelKey,
  recordStandardPickKey,
} from '../modules/recorder/formula/evaluator';
import { buildStandardVariables, type StandardVariableSource } from './referenceStandardVariables';
import {
  findStandardColumnKey,
  isRowEmpty,
  mergeFailureKind,
  resolveRowFailure,
  resolveSummaryError,
  type StandardsById,
} from './recorderTemplateMockup';

/** A column whose OWN formula failed (not a cascade), with its own message. */
export interface TraceErrorCause {
  label: string;
  /** The column's or summary field's label in the template, or null when it has none. */
  name: string | null;
  message: string;
}

/**
 * Phase 49L (owner decision L2): why a row or summary cell has no value, in
 * the technician's words. `waiting` lists every input actually missing, once
 * each; `error` lists the columns whose own formula failed; `blank-row` is a
 * row with nothing typed (L1). Present only on a cell that has an error.
 */
export interface TraceRootCause {
  kind: 'blank-row' | 'waiting' | 'error';
  waitingFor: string[];
  errors: TraceErrorCause[];
}

/** A row or summary cell's trace, with its root cause when it has no value. */
export type RecordTraceNode = ComputedTraceNode & { rootCause?: TraceRootCause };

/** Every formula column's own trace, for every row, keyed `${sectionId}_${columnId}`. */
export type RecordTraceRows = Array<Record<string, RecordTraceNode>>;

/** Every summary field's trace, keyed by field id (no `SUMMARY_` prefix — matches `MockupResult.summary`). */
export type RecordTraceSummary = Record<string, RecordTraceNode>;

/** Every report block's cell traces, keyed by block id then `${blockId}_${columnId}`, one entry per that block's OWN row. */
export type RecordTraceBlocks = Record<string, RecordTraceRows>;

export interface RecordTrace {
  rows: RecordTraceRows;
  summary: RecordTraceSummary;
  blocks: RecordTraceBlocks;
}

/** ADR-017: the typed cells of each report block's own rows — same shape `evaluateMockup` takes. */
export type BlockRowsInput = Record<string, Array<Record<string, CellValue>>>;

export interface TraceRecordInput {
  template: RecorderTemplate;
  rows: Array<Record<string, CellValue>>;
  env: Record<string, CellValue>;
  standardsById?: StandardsById;
  /** Identity for `reference-standard` nodes, keyed the same as `standardsById`. Absent means nodes carry `standard: null`. */
  standardIdentityById?: Record<string, TraceStandardIdentity>;
  blockRows?: BlockRowsInput;
  /** Human column/field names by label, e.g. `{ CAL_ERR: 'Error' }` — passed straight through to `TraceOptions`. */
  names?: Record<string, string>;
  /** ADR-011 display rendering — see trace.ts's header for why this is caller-supplied, never computed here. */
  formatDisplay?: (label: string, value: FormulaValue) => string | null;
}

function buildCustomFunctions(template: RecorderTemplate): {
  bindings: Record<string, CustomFunctionBinding>;
  sources: Record<string, string>;
} {
  const bindings: Record<string, CustomFunctionBinding> = {};
  const sources: Record<string, string> = {};
  for (const fn of template.customFunctions) {
    try {
      const source = customFunctionToSource(fn);
      const def = parseFunctionDefinition(source);
      bindings[def.name] = { name: def.name, params: def.params, body: def.body };
      // `traceExpression`'s TraceOptions wants the BODY text only (what
      // follows `return`), not the whole `def ...` source — mirrors what
      // `evaluateMockup`'s own customFunctionToSource produces, minus the
      // wrapper, since that wrapper's positions are meaningless to a reader.
      sources[def.name] = fn.expression;
    } catch {
      // Same as evaluateMockup: an invalid function body is reported by
      // Verify; the trace simply cannot expand it, and any caller reaches
      // "Unknown function" the same way evaluation already would.
    }
  }
  return { bindings, sources };
}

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

// ── Splicing ─────────────────────────────────────────────────────────────

const MAX_SPLICE_DEPTH = 128;

function cycleNode(node: ComputedTraceNode, message: string): ComputedTraceNode {
  return {
    ...node,
    value: null,
    displayValue: null,
    error: { kind: 'invalid-computation', message },
    expression: null,
    substituted: null,
    inputs: [],
    notEvaluated: [],
  };
}

/** An explicit node for a formula column `evaluationOrder` never reached (a cycle). */
function unreachedColumnNode(column: string, name: string | null): ComputedTraceNode {
  return {
    provenance: 'computed',
    label: column,
    name,
    parameter: null,
    value: null,
    displayValue: null,
    error: {
      kind: 'invalid-computation',
      message: `'${column}' could not be evaluated — it is part of a circular reference between formula columns. The pinned template version may predate cycle detection.`,
    },
    origin: { kind: 'expression' },
    expression: null,
    substituted: null,
    inputs: [],
    notEvaluated: [],
  };
}

interface SpliceContext {
  /** This same scope's OTHER already-built traces — this row's formula columns, or this block row's formula columns. */
  ownScope: Map<string, ComputedTraceNode>;
  /** Per-measurement-row formula-column traces, indexed by row — used only inside an aggregate's inputs. */
  rowScopes: RecordTraceRows;
  /** Record-wide summary-field traces. */
  summary: Map<string, ComputedTraceNode>;
}

function spliceFormulaColumnLeaf(
  node: TraceNode,
  target: ComputedTraceNode | undefined,
  visiting: Set<string>,
  depth: number,
): TraceNode {
  if (node.provenance !== 'computed') return node;
  if (depth > MAX_SPLICE_DEPTH) return cycleNode(node, 'Trace depth limit reached — likely a circular reference.');
  if (!target) {
    return cycleNode(
      node,
      `'${node.label}' could not be traced — its own formula was not evaluated (likely a circular reference).`,
    );
  }
  if (visiting.has(node.label)) {
    return cycleNode(node, `Circular reference detected at '${node.label}'.`);
  }
  // Phase 49L: a read of a formula column that failed earlier in this row
  // carries the evaluator's "'X' is not a known column." — true only of a
  // typo. The column exists, so show why IT has no value, as its cell does.
  const readFailedColumn = node.error !== null && target.error !== null && node.error.message === `'${node.label}' is not a known column.`;
  // `target` was fully built (and itself already spliced) earlier in
  // evaluation order — attaching it is O(1), not further recursion. See
  // this file's header for why `visiting`/depth are a backstop, not load-bearing.
  return {
    ...node,
    ...(readFailedColumn ? { error: target.error } : {}),
    origin: target.origin,
    expression: target.expression,
    substituted: target.substituted,
    inputs: target.inputs,
    notEvaluated: target.notEvaluated,
  };
}

function spliceSummaryFieldLeaf(node: TraceNode, target: ComputedTraceNode | undefined): TraceNode {
  if (node.provenance !== 'computed') return node;
  if (!target) {
    return cycleNode(node, `'${node.label}' could not be traced — its own summary field was not evaluated.`);
  }
  // Phase 49K: a read of a summary field that failed earlier carries the
  // evaluator's "'SUMMARY_X' is not a known summary field." — true only of a
  // typo. The field exists, so show why IT has no value.
  const readFailedField = node.error !== null && target.error !== null && node.error.message === `'${node.label}' is not a known summary field.`;
  return {
    ...node,
    ...(readFailedField ? { error: target.error } : {}),
    origin: target.origin,
    expression: target.expression,
    substituted: target.substituted,
    inputs: target.inputs,
    notEvaluated: target.notEvaluated,
  };
}

function spliceNode(node: TraceNode, ctx: SpliceContext, visiting: Set<string>, depth: number): TraceNode {
  if (node.provenance !== 'computed') return node;
  if (depth > MAX_SPLICE_DEPTH) return cycleNode(node, 'Trace depth limit reached — likely a circular reference.');

  if (node.origin.kind === 'column-aggregate') {
    // Aggregate inputs are the consumed row values, IN ROW ORDER (trace.ts's
    // own guarantee) — array position is the row index, so no separate
    // rowIndex field is needed to know which per-row scope to splice from.
    return {
      ...node,
      inputs: node.inputs.map((child, i) =>
        spliceFormulaColumnLeaf(child, ctx.rowScopes[i]?.[child.label], visiting, depth + 1),
      ),
    };
  }
  if (node.origin.kind === 'reference' && node.origin.refers === 'formula-column') {
    return spliceFormulaColumnLeaf(node, ctx.ownScope.get(node.label), visiting, depth);
  }
  if (node.origin.kind === 'reference' && node.origin.refers === 'summary-field') {
    return spliceSummaryFieldLeaf(node, ctx.summary.get(node.label));
  }
  return { ...node, inputs: node.inputs.map((c) => spliceNode(c, ctx, visiting, depth + 1)) };
}

// ── Row-scoped formula columns ──────────────────────────────────────────

interface FormulaColumnSpec {
  column: string;
  source: string;
}

function rowFormulaColumns(template: RecorderTemplate): FormulaColumnSpec[] {
  return template.sections.flatMap((section) =>
    section.columns
      .filter((c) => c.type === 'formula' && c.expression)
      .map((c) => ({ column: `${section.id}_${c.id}`, source: c.expression as string })),
  );
}

/** Traces every formula column for one row, splicing column-to-column references as it goes. */
function traceRow(
  formulaColumns: FormulaColumnSpec[],
  evaluationOrder: string[],
  rawRow: Record<string, CellValue>,
  env: Record<string, CellValue>,
  std: Record<string, CellValue> | null,
  customFunctions: Record<string, CustomFunctionBinding>,
  functionSources: Record<string, string>,
  rowIndex: number,
  standard: TraceStandardIdentity | null,
  names: Record<string, string> | undefined,
  formatDisplay: TraceOptions['formatDisplay'],
  /** Phase 49G: the pre-row summary values this row may read (null = that field failed). */
  rowSummary: Record<string, CellValue>,
  /** Phase 49G: their traces, so a `SUMMARY_` this row reads opens its own trace. */
  summaryTraces: Map<string, ComputedTraceNode>,
  /** Phase 49L: the pre-row fields that failed, keyed `SUMMARY_<id>`, with their kind. */
  failedSummaries: Map<string, FailureKind>,
): { rowData: Record<string, CellValue>; traces: Record<string, ComputedTraceNode>; cascaded: Set<string> } {
  const sourceByColumn = new Map(formulaColumns.map((f) => [f.column, f.source]));
  const formulaColumnKeys = formulaColumns.map((f) => f.column);
  const rowData: Record<string, CellValue> = { ...rawRow };
  const traces = new Map<string, ComputedTraceNode>();
  // Phase 49L: the columns failed so far in this row, and which of them only
  // failed because a dependency did — the cells' cascade rule, so the trace
  // and the grid always agree on kind and message.
  const failedColumns = new Map<string, FailureKind>();
  const cascaded = new Set<string>();

  for (const column of evaluationOrder) {
    const source = sourceByColumn.get(column);
    if (!source) continue;
    const options: TraceOptions = {
      functionSources,
      names,
      formatDisplay,
      rowIndex,
      standard,
      formulaColumns: formulaColumnKeys,
    };
    let node = traceExpression(
      source,
      { kind: 'row', row: rowData, env, std, summary: rowSummary, customFunctions },
      options,
      column,
    );
    node = spliceNode(node, { ownScope: traces, rowScopes: [], summary: summaryTraces }, new Set(), 0) as ComputedTraceNode;
    if (node.error) {
      const cascade = resolveRowFailure(node.error.message, column, sourceByColumn, failedColumns, failedSummaries);
      if (cascade) {
        node = { ...node, error: cascade };
        cascaded.add(column);
      }
      failedColumns.set(column, node.error!.kind);
    }
    traces.set(column, node);
    if (node.error === null && node.value !== null) rowData[column] = node.value as CellValue;
  }

  for (const { column } of formulaColumns) {
    if (!traces.has(column)) traces.set(column, unreachedColumnNode(column, names?.[column] ?? null));
  }

  return { rowData, traces: Object.fromEntries(traces), cascaded };
}

const BLANK_ROW_MESSAGE = 'This row has no data yet.';

/**
 * Phase 49L (L1): a blank row's formulas are not evaluated (evaluateMockup
 * gives its cells `{ value: null }`). Each traces as one quiet line saying so,
 * with the formula as authored and nothing substituted.
 */
function traceBlankRow(
  formulaColumns: FormulaColumnSpec[],
  evaluationOrder: string[],
  names: Record<string, string> | undefined,
): Record<string, RecordTraceNode> {
  const sourceByColumn = new Map(formulaColumns.map((f) => [f.column, f.source]));
  const traces: Record<string, RecordTraceNode> = {};
  for (const column of evaluationOrder) {
    const source = sourceByColumn.get(column);
    if (!source) continue;
    traces[column] = {
      provenance: 'computed',
      label: column,
      name: names?.[column] ?? null,
      parameter: null,
      value: null,
      displayValue: null,
      error: { kind: 'awaiting-input', message: BLANK_ROW_MESSAGE },
      origin: { kind: 'expression' },
      expression: source,
      substituted: source,
      inputs: [],
      notEvaluated: [],
      rootCause: { kind: 'blank-row', waitingFor: [], errors: [] },
    };
  }
  for (const { column } of formulaColumns) {
    if (!(column in traces)) traces[column] = unreachedColumnNode(column, names?.[column] ?? null);
  }
  return traces;
}

// ── Summary fields ───────────────────────────────────────────────────────

/** Mirrors `evaluateMockup`'s own summary dependency graph exactly (SUMMARY_* cross-references only). */
function summaryEdges(template: RecorderTemplate): Map<string, string[]> {
  const edges = new Map<string, string[]>();
  for (const field of template.summaryFields) {
    const deps: string[] = [];
    try {
      walk(parseExpression(field.expression), (node) => {
        if (node.type === 'Identifier' && node.name.startsWith('SUMMARY_')) {
          const depId = node.name.slice('SUMMARY_'.length);
          if (template.summaryFields.some((f) => f.id === depId)) deps.push(depId);
        }
      });
    } catch {
      // A syntax error surfaces when this field is traced below, same as evaluateMockup.
    }
    edges.set(field.id, deps);
  }
  return edges;
}

function summaryEvaluationOrder(template: RecorderTemplate): string[] {
  return topologicalSort(
    template.summaryFields.map((f) => f.id),
    summaryEdges(template),
  ).order;
}

/**
 * Phase 49G: a pre-row field is traced over the rows that hold data only, so
 * its aggregates number their inputs within that filtered list. Puts back the
 * index into the record's own `rows` (what `EnteredTraceNode.rowIndex` means).
 * Run BEFORE splicing, so a spliced-in field is never mapped twice.
 */
function withRecordRowIndexes(node: TraceNode, originalIndex: number[]): TraceNode {
  if (node.provenance !== 'computed') return node;
  if (node.origin.kind === 'column-aggregate') {
    return {
      ...node,
      inputs: node.inputs.map((child) =>
        child.provenance === 'entered' && child.rowIndex !== null
          ? { ...child, rowIndex: originalIndex[child.rowIndex] ?? child.rowIndex }
          : child,
      ),
    };
  }
  return { ...node, inputs: node.inputs.map((child) => withRecordRowIndexes(child, originalIndex)) };
}

interface PreRowSummaryTrace {
  /** Successful values only, keyed `SUMMARY_<id>` — what the summary pass starts from. */
  summaryValues: Record<string, CellValue>;
  /** What each row reads: the value, or null for a field that failed. */
  rowSummary: Record<string, CellValue>;
  traces: Map<string, ComputedTraceNode>;
}

/**
 * Phase 49G — mirrors `evaluateMockup`'s pre-row step: the row-visible fields
 * some column formula reads, traced before the rows over the rows that hold
 * data, in their own dependency order.
 */
function tracePreRowSummaryFields(
  template: RecorderTemplate,
  rows: Array<Record<string, CellValue>>,
  env: Record<string, CellValue>,
  customFunctions: Record<string, CustomFunctionBinding>,
  functionSources: Record<string, string>,
  formulaColumnKeys: string[],
  names: Record<string, string> | undefined,
  formatDisplay: TraceOptions['formatDisplay'],
): PreRowSummaryTrace {
  const result: PreRowSummaryTrace = { summaryValues: {}, rowSummary: {}, traces: new Map() };
  const preRowIds = preRowSummaryIds(template);
  if (preRowIds.length === 0) return result;

  const filled = rows
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => !isRowEmpty(template, row as RecordRow));
  const filledRows = filled.map(({ row }) => row);
  const originalIndex = filled.map(({ index }) => index);

  for (const fieldId of topologicalSort(preRowIds, summaryEdges(template)).order) {
    const field = template.summaryFields.find((f) => f.id === fieldId);
    if (!field) continue;
    const label = `SUMMARY_${fieldId}`;
    const options: TraceOptions = { functionSources, names, formatDisplay, formulaColumns: formulaColumnKeys };
    let node = traceExpression(
      field.expression,
      { kind: 'summary', rows: filledRows, env, summary: result.summaryValues, customFunctions },
      options,
      label,
    );
    node = withRecordRowIndexes(node, originalIndex) as ComputedTraceNode;
    node = spliceNode(node, { ownScope: new Map(), rowScopes: [], summary: result.traces }, new Set(), 0) as ComputedTraceNode;
    result.traces.set(label, node);
    if (node.error === null && node.value !== null) {
      result.summaryValues[label] = node.value as CellValue;
      result.rowSummary[label] = node.value as CellValue;
    } else {
      result.rowSummary[label] = null;
    }
  }
  return result;
}

function traceSummaryFields(
  template: RecorderTemplate,
  rowDataForSummary: Array<Record<string, CellValue>>,
  env: Record<string, CellValue>,
  customFunctions: Record<string, CustomFunctionBinding>,
  functionSources: Record<string, string>,
  formulaColumnKeys: string[],
  rowScopes: RecordTraceRows,
  names: Record<string, string> | undefined,
  formatDisplay: TraceOptions['formatDisplay'],
  /** Phase 49G: reused unchanged, never traced a second time. */
  preRow: PreRowSummaryTrace,
  /** Phase 49K: each of `rowDataForSummary`'s rows' index in the record's own `rows`. */
  originalIndex: number[],
  /** Phase 49K correction: formula columns that failed in the filled rows, with their worst kind. */
  failedColumnKinds: Map<string, 'awaiting-input' | 'invalid-computation'>,
): { summaryValues: Record<string, CellValue>; traces: Map<string, ComputedTraceNode> } {
  const summaryValues: Record<string, CellValue> = { ...preRow.summaryValues };
  const traces = new Map<string, ComputedTraceNode>();
  // Phase 49K: which fields failed, and how — as evaluateMockup keeps them.
  const failedSummaries = new Map<string, 'awaiting-input' | 'invalid-computation'>();
  for (const [label, node] of preRow.traces) {
    if (node.error) failedSummaries.set(label, node.error.kind);
  }

  for (const fieldId of summaryEvaluationOrder(template)) {
    const label = `SUMMARY_${fieldId}`;
    const preRowTrace = preRow.traces.get(label);
    if (preRowTrace) {
      traces.set(label, preRowTrace);
      continue;
    }
    const field = template.summaryFields.find((f) => f.id === fieldId);
    if (!field) continue;
    const options: TraceOptions = { functionSources, names, formatDisplay, formulaColumns: formulaColumnKeys };
    let node = traceExpression(
      field.expression,
      { kind: 'summary', rows: rowDataForSummary, env, summary: summaryValues, customFunctions },
      options,
      label,
    );
    node = withRecordRowIndexes(node, originalIndex) as ComputedTraceNode;
    node = spliceNode(
      node,
      { ownScope: new Map(), rowScopes, summary: traces },
      new Set(),
      0,
    ) as ComputedTraceNode;
    if (node.error) {
      // Phase 49K: the same "has no value because its dependency…" as evaluateMockup.
      const resolved = resolveSummaryError(node.error, label, failedSummaries, failedColumnKinds);
      node = { ...node, error: resolved.error ?? node.error };
      failedSummaries.set(label, node.error!.kind);
    }
    traces.set(label, node);
    if (node.error === null && node.value !== null) summaryValues[label] = node.value as CellValue;
  }
  // As in evaluateMockup: a loop among OTHER fields cuts the order short, and
  // a pre-row field the rows already read is still reported.
  for (const [label, node] of preRow.traces) {
    if (!traces.has(label)) traces.set(label, node);
  }

  return { summaryValues, traces };
}

// ── Report blocks (ADR-017 D4) ───────────────────────────────────────────

function traceBlocks(
  template: RecorderTemplate,
  blockRows: BlockRowsInput,
  rowDataForSummary: Array<Record<string, CellValue>>,
  env: Record<string, CellValue>,
  summaryValues: Record<string, CellValue>,
  customFunctions: Record<string, CustomFunctionBinding>,
  functionSources: Record<string, string>,
  formulaColumnKeys: string[],
  rowScopes: RecordTraceRows,
  summaryTraces: Map<string, ComputedTraceNode>,
  baseShape: TemplateShape,
  names: Record<string, string> | undefined,
  formatDisplay: TraceOptions['formatDisplay'],
  /** Phase 49K: each of `rowDataForSummary`'s rows' index in the record's own `rows`. */
  originalIndex: number[],
): RecordTraceBlocks {
  const result: RecordTraceBlocks = {};

  for (const block of template.reportBlocks ?? []) {
    if (block.kind !== 'table') continue;

    const blockColumnKeys = block.columns.map((c) => `${block.id}_${c.id}`);
    const blockShape: TemplateShape = { ...baseShape, blockColumns: blockColumnKeys };
    const blockFormulaColumns: FormulaColumnSpec[] = block.columns
      .filter((c) => c.type === 'formula' && c.expression)
      .map((c) => ({ column: `${block.id}_${c.id}`, source: c.expression as string }));
    const { evaluationOrder: blockOrder } = validateColumnFormulas(blockFormulaColumns, blockShape);
    const sourceByColumn = new Map(blockFormulaColumns.map((f) => [f.column, f.source]));

    result[block.id] = (blockRows[block.id] ?? []).map((rawBlockRow) => {
      const blockData: Record<string, CellValue> = { ...rawBlockRow };
      const traces = new Map<string, ComputedTraceNode>();

      for (const column of blockOrder) {
        const source = sourceByColumn.get(column);
        if (!source) continue;
        const options: TraceOptions = {
          functionSources,
          names,
          formatDisplay,
          formulaColumns: [...formulaColumnKeys, ...blockColumnKeys],
        };
        let node = traceExpression(
          source,
          {
            kind: 'block',
            block: blockData,
            rows: rowDataForSummary,
            env,
            summary: summaryValues,
            customFunctions,
          },
          options,
          column,
        );
        node = withRecordRowIndexes(node, originalIndex) as ComputedTraceNode;
        node = spliceNode(
          node,
          { ownScope: traces, rowScopes, summary: summaryTraces },
          new Set(),
          0,
        ) as ComputedTraceNode;
        traces.set(column, node);
        if (node.error === null && node.value !== null) blockData[column] = node.value as CellValue;
      }

      for (const { column } of blockFormulaColumns) {
        if (!traces.has(column)) traces.set(column, unreachedColumnNode(column, names?.[column] ?? null));
      }

      return Object.fromEntries(traces);
    });
  }

  return result;
}

// ── Root causes (Phase 49L, owner decision L2) ───────────────────────────
//
// A waiting cell names the inputs actually missing, not the column before
// it; a failed cell names the column whose own formula failed. The evaluator
// stops at the FIRST missing value, so one trace shows only one. To list every
// missing input once, the cell's formula is traced again with each missing
// value found so far given a stand-in value (PLACEHOLDER), until it runs
// through or meets something a stand-in cannot fix (a genuine error). This
// only ever runs the real engine (`traceExpression`) on copies of the inputs:
// nothing here decides what a formula needs, and no cell's value is touched.
//
// Known limit: a stand-in can steer an `if` differently from the real value,
// so in rare formulas an input on the other branch may be listed, or missed.

type FailureKind = 'awaiting-input' | 'invalid-computation';

/** The stand-in for a missing value while looking for the next one. */
const PLACEHOLDER = 1;
/** More stand-ins than any formula has inputs; stops a formula that never runs through. */
const MAX_STAND_INS = 64;

/** One missing input. `describe` gets the row of the cell being explained, so a standard can say "this row". */
interface MissingInput {
  key: string;
  describe: (cellRow: number | null) => string;
}

interface Causes {
  missing: MissingInput[];
  errors: TraceErrorCause[];
}

const noCauses = (): Causes => ({ missing: [], errors: [] });

function mergeCauses(into: Causes, from: Causes): void {
  for (const item of from.missing) {
    if (!into.missing.some((m) => m.key === item.key)) into.missing.push(item);
  }
  for (const error of from.errors) {
    if (!into.errors.some((e) => e.label === error.label)) into.errors.push(error);
  }
}

/** The template's own words for everything a formula can read. */
interface CauseLabels {
  columns: Map<string, string>;
  fields: Map<string, string>;
  rounds: string[];
  directionInputs: Map<string, string>;
  recordInputs: Map<string, string>;
  directions: Map<string, string>;
  /** Phase 67B: per-record standard id -> label, e.g. SW -> 'Stopwatch'. */
  recordStandards: Map<string, string>;
}

function causeLabels(template: RecorderTemplate): CauseLabels {
  const byId = (items: Array<{ id: string; label?: string }> | undefined) =>
    new Map((items ?? []).map((item) => [item.id, item.label?.trim() || item.id]));
  const columns = new Map<string, string>();
  for (const section of template.sections) {
    for (const column of section.columns) columns.set(`${section.id}_${column.id}`, column.label?.trim() || column.id);
  }
  return {
    columns,
    fields: new Map(template.summaryFields.map((f) => [`SUMMARY_${f.id}`, f.label?.trim() || f.id])),
    rounds: (template.environmentRounds ?? []).map((r) => r.label?.trim() ?? ''),
    directionInputs: byId(template.directionInputs),
    recordInputs: byId(template.recordInputs),
    directions: byId(template.directions),
    recordStandards: byId(template.recordStandards),
  };
}

/** A record-level value (ENV_/REPORT_/UUC_/REC_/DIR_/RSTD_), in the technician's words. */
function recordValueLabel(name: string, labels: CauseLabels): string {
  if (isRecordStandardName(name)) {
    const { id, constant } = parseRecordStandardName(name);
    const label = labels.recordStandards.get(id);
    return label && constant !== null ? `${label} K${constant}` : name;
  }
  const round = /^ENV_TEMP_R(\d+)$/.exec(name);
  if (round) return labels.rounds[Number(round[1]) - 1] || `Round ${round[1]} temperature`;
  if (name === 'UUC_RES') return 'Resolution in the Job item';
  if (name === 'UUC_TO_N') return 'Unit in the Job item';
  if (name.startsWith('REPORT_')) return 'Reporting unit';
  if (name.startsWith('DIR_IN_')) return labels.directionInputs.get(name.slice('DIR_IN_'.length)) ?? name;
  if (name.startsWith('DIR_IS_')) return labels.directions.get(name.slice('DIR_IS_'.length)) ?? name;
  if (name.startsWith('REC_')) return labels.recordInputs.get(name.slice('REC_'.length)) ?? name;
  return name;
}

/**
 * Phase 67B: the caller's names plus "Stopwatch K1" for every
 * `RSTD_<ID>_K<n>` the env map holds, so View calculation names a stopwatch
 * constant in the technician's words. The caller's names win. Without a
 * declared per-record standard, the caller's names are returned as they are.
 */
function withRecordStandardNames(
  names: Record<string, string> | undefined,
  env: Record<string, CellValue>,
  template: RecorderTemplate,
): Record<string, string> | undefined {
  if ((template.recordStandards ?? []).length === 0) return names;
  const labels = causeLabels(template);
  const added: Record<string, string> = {};
  for (const key of Object.keys(env)) {
    if (!isRecordStandardName(key)) continue;
    const label = recordValueLabel(key, labels);
    if (label !== key) added[key] = label;
  }
  return Object.keys(added).length === 0 ? names : { ...added, ...names };
}

/** An empty record-level value, as a missing input. */
function recordValueInput(name: string, labels: CauseLabels): MissingInput {
  const text = recordValueLabel(name, labels);
  return { key: `value:${name}`, describe: () => text };
}

/**
 * Phase 67B: a per-record standard nobody has picked yet, as one missing input
 * named by its label ("Stopwatch") however many of its K's the formula reads.
 * Null for a name that is not a declared, unpicked standard's — a missing
 * constant of a picked device is an error, not a missing input.
 */
function recordStandardInput(
  name: string,
  env: Record<string, CellValue>,
  labels: CauseLabels,
): MissingInput | null {
  if (!isRecordStandardName(name)) return null;
  const { id } = parseRecordStandardName(name);
  const label = labels.recordStandards.get(id);
  if (!label || !Object.prototype.hasOwnProperty.call(env, recordStandardLabelKey(id))) return null;
  const picked = env[recordStandardPickKey(id)];
  if (typeof picked === 'string' && picked !== '') return null;
  return { key: `rstd:${id}`, describe: () => label };
}

/** A row's reference standard, not selected or without the value a formula reads. */
function standardInput(name: string, row: number, notSelected: boolean): MissingInput {
  return {
    key: notSelected ? `std:${row}` : `std:${row}:${name}`,
    describe: (cellRow) => {
      const where = row === cellRow ? 'this row' : `row ${row + 1}`;
      return notSelected ? `Standard not selected in ${where}` : `${name} of the standard selected in ${where}`;
    },
  };
}

/** An empty typed cell: "UUC Run 1 (row 2)". */
function typedInput(column: string, row: number, labels: CauseLabels): MissingInput {
  const label = labels.columns.get(column) ?? column;
  return { key: `typed:${column}:${row}`, describe: () => `${label} (row ${row + 1})` };
}

const RECORD_VALUE_PATTERN = /^(ENV|REPORT|UUC|REC|DIR)_/;

/**
 * The input a failure message names. A custom function's arguments that fail
 * leave no node in the trace, so the message is the one place that says which
 * input it was — the evaluator's wording (readCell, the STD_ branch, the
 * unknown-column check) and the cascade rule's.
 */
const NAMED_INPUT_PATTERNS = [
  /because its dependency '([A-Z][A-Z0-9_]*)' does not have a value\.$/,
  /^'([A-Z][A-Z0-9_]*)' is not a known (?:column|summary field)\.$/,
  /^([A-Z][A-Z0-9_]*) has no value yet\.$/,
  /, so (STD_[A-Z0-9_]+) has no value\.$/,
  // Phase 67B: the evaluator's not-picked message for a per-record standard.
  /, so (RSTD_[A-Z0-9_]+) has no value\.$/,
];

function inputNamedBy(message: string): string | null {
  for (const pattern of NAMED_INPUT_PATTERNS) {
    const match = pattern.exec(message);
    if (match) return match[1];
  }
  return null;
}

/** Every `STD_*` name in a formula — a row without a standard needs all of them stood in at once. */
function standardNames(source: string): string[] {
  const names = new Set<string>();
  try {
    walk(parseExpression(source), (node) => {
      if (node.type === 'Identifier' && node.name.startsWith('STD_')) names.add(node.name);
    });
  } catch {
    // A formula that does not parse has no inputs to stand in.
  }
  return [...names];
}

/**
 * The failures in one trace that a stand-in could get past: leaves that read
 * an empty value, and references to a column or summary field that failed.
 * References are not opened — their own trace answers for them. A spliced
 * reference carries its target's origin, so it is told by its label instead.
 */
function failuresIn(node: TraceNode, isReference: (label: string) => boolean, found: TraceNode[] = []): TraceNode[] {
  for (const child of node.provenance === 'computed' ? node.inputs : []) {
    if (!child.error) continue;
    if (child.provenance === 'computed' && !isReference(child.label)) failuresIn(child, isReference, found);
    else found.push(child);
  }
  return found;
}

const EMPTY = (value: CellValue | undefined) => value === null || value === undefined || value === '';

/** A summary field's message that only says another field or column failed (resolveSummaryError). */
const SUMMARY_CASCADE_PATTERN = /^SUMMARY_[A-Z][A-Z0-9]* has no value because /;
/** Every message by which an aggregate says a column has no value in some row. */
const AGGREGATE_COLUMN_PATTERNS = [
  /has no value because ([A-Z][A-Z0-9_]*) has no value in every row yet\.$/,
  /^([A-Z][A-Z0-9_]*) is not filled in for every row yet\.$/,
  /^'([A-Z][A-Z0-9_]*)' is not a known column\.$/,
];

/** One traced measurement row, as the root-cause pass needs it. */
interface TracedRow {
  rowIndex: number;
  blank: boolean;
  rowData: Record<string, CellValue>;
  std: Record<string, CellValue> | null;
  traces: Record<string, RecordTraceNode>;
  cascaded: Set<string>;
}

interface CauseInput {
  template: RecorderTemplate;
  labels: CauseLabels;
  rawRows: Array<Record<string, CellValue>>;
  rows: TracedRow[];
  filledIndex: number[];
  sourceByColumn: Map<string, string>;
  formulaColumnKeys: string[];
  env: Record<string, CellValue>;
  customFunctions: Record<string, CustomFunctionBinding>;
  functionSources: Record<string, string>;
  rowSummary: Record<string, CellValue>;
  summaryValues: Record<string, CellValue>;
  summaryTraces: Map<string, ComputedTraceNode>;
}

/** Finds and memoizes the root causes of every failed row cell and summary field. */
function createCauseFinder(input: CauseInput) {
  const { labels, rows, sourceByColumn, env, customFunctions, functionSources, formulaColumnKeys } = input;
  const rowMemo = new Map<string, Causes>();
  const summaryMemo = new Map<string, Causes>();
  const visiting = new Set<string>();
  const isSummaryField = (label: string) => labels.fields.has(label);
  const isRowReference = (label: string) => sourceByColumn.has(label) || isSummaryField(label);

  function ownError(label: string, message: string): TraceErrorCause {
    return { label, name: labels.columns.get(label) ?? labels.fields.get(label) ?? null, message };
  }

  /** Every filled row in which `column` has no value, as causes. */
  function columnCauses(column: string): Causes {
    const causes = noCauses();
    for (const index of input.filledIndex) {
      if (sourceByColumn.has(column)) {
        if (rows[index].traces[column]?.error) mergeCauses(causes, rowCauses(index, column));
      } else if (labels.columns.has(column) && EMPTY(input.rawRows[index][column])) {
        causes.missing.push(typedInput(column, index, labels));
      }
    }
    return causes;
  }

  function rowCauses(rowIndex: number, column: string): Causes {
    const key = `${rowIndex}:${column}`;
    const memo = rowMemo.get(key);
    if (memo) return memo;
    const row = rows[rowIndex];
    const node = row.traces[column];
    const source = sourceByColumn.get(column);
    if (!node?.error || visiting.has(key)) return noCauses();
    visiting.add(key);
    const causes = noCauses();
    if (node.error.kind === 'invalid-computation' && !row.cascaded.has(column)) {
      causes.errors.push(ownError(column, node.error.message));
    }
    if (source && !row.blank) {
      const rowValues = { ...row.rowData };
      const envValues = { ...env };
      const summary = { ...input.rowSummary };
      let std = row.std ? { ...row.std } : null;
      const stoodIn = new Set<string>();
      /** Records why `name` has no value and gives it a stand-in; false for a genuine error. */
      const standIn = (name: string): boolean => {
        if (stoodIn.has(name)) return false;
        if (sourceByColumn.has(name)) {
          mergeCauses(causes, rowCauses(rowIndex, name));
          rowValues[name] = PLACEHOLDER;
        } else if (isSummaryField(name)) {
          mergeCauses(causes, summaryCauses(name));
          summary[name] = PLACEHOLDER;
        } else if (name.startsWith('STD_')) {
          if (std && !EMPTY(std[name])) return false;
          causes.missing.push(standardInput(name, rowIndex, row.std === null));
          std = { ...(std ?? {}) };
          for (const stdName of standardNames(source)) if (EMPTY(std[stdName])) std[stdName] = PLACEHOLDER;
        } else if (labels.columns.has(name)) {
          if (!Object.prototype.hasOwnProperty.call(rowValues, name) || !EMPTY(rowValues[name])) return false;
          causes.missing.push(typedInput(name, rowIndex, labels));
          rowValues[name] = PLACEHOLDER;
        } else if (RECORD_VALUE_PATTERN.test(name)) {
          if (!Object.prototype.hasOwnProperty.call(envValues, name) || !EMPTY(envValues[name])) return false;
          causes.missing.push(recordValueInput(name, labels));
          envValues[name] = PLACEHOLDER;
        } else if (isRecordStandardName(name)) {
          const missing = recordStandardInput(name, envValues, labels);
          if (!missing) return false;
          causes.missing.push(missing);
          envValues[name] = PLACEHOLDER;
        } else {
          return false;
        }
        stoodIn.add(name);
        return true;
      };
      let current: ComputedTraceNode = node;
      for (let i = 0; i < MAX_STAND_INS && current.error; i++) {
        const named = [...failuresIn(current, isRowReference).map((n) => n.label), inputNamedBy(current.error.message)];
        let progressed = false;
        for (const name of named) if (name && standIn(name)) progressed = true;
        if (!progressed) break;
        current = traceExpression(
          source,
          { kind: 'row', row: rowValues, env: envValues, std, summary, customFunctions },
          { functionSources, rowIndex, formulaColumns: formulaColumnKeys },
          column,
        );
      }
    }
    visiting.delete(key);
    rowMemo.set(key, causes);
    return causes;
  }

  function summaryCauses(label: string): Causes {
    const memo = summaryMemo.get(label);
    if (memo) return memo;
    const node = input.summaryTraces.get(label);
    const field = input.template.summaryFields.find((f) => `SUMMARY_${f.id}` === label);
    if (!node?.error || !field || visiting.has(label)) return noCauses();
    visiting.add(label);
    const causes = noCauses();
    if (node.error.kind === 'invalid-computation' && !SUMMARY_CASCADE_PATTERN.test(node.error.message)) {
      causes.errors.push(ownError(label, node.error.message));
    }
    const filledRows = input.filledIndex.map((index) => ({ ...rows[index].rowData }));
    const envValues = { ...env };
    const summary = { ...input.summaryValues };
    const stoodIn = new Set<string>();
    const standIn = (name: string): boolean => {
      if (stoodIn.has(name)) return false;
      if (isSummaryField(name)) {
        mergeCauses(causes, summaryCauses(name));
        summary[name] = PLACEHOLDER;
      } else if (RECORD_VALUE_PATTERN.test(name)) {
        if (!Object.prototype.hasOwnProperty.call(envValues, name) || !EMPTY(envValues[name])) return false;
        causes.missing.push(recordValueInput(name, labels));
        envValues[name] = PLACEHOLDER;
      } else if (isRecordStandardName(name)) {
        const missing = recordStandardInput(name, envValues, labels);
        if (!missing) return false;
        causes.missing.push(missing);
        envValues[name] = PLACEHOLDER;
      } else {
        return false;
      }
      stoodIn.add(name);
      return true;
    };
    let current: ComputedTraceNode = node;
    for (let i = 0; i < MAX_STAND_INS && current.error; i++) {
      const message = current.error.message;
      const named = [...failuresIn(current, isSummaryField).map((n) => n.label), inputNamedBy(message)];
      let progressed = false;
      for (const name of named) if (name && standIn(name)) progressed = true;
      // An aggregate over a column that has no value in some filled row.
      const column = AGGREGATE_COLUMN_PATTERNS.map((p) => p.exec(message)?.[1]).find(Boolean);
      if (!progressed && column && labels.columns.has(column) && !stoodIn.has(column)) {
        mergeCauses(causes, columnCauses(column));
        for (const row of filledRows) if (EMPTY(row[column])) row[column] = PLACEHOLDER;
        stoodIn.add(column);
        progressed = true;
      }
      if (!progressed) break;
      current = traceExpression(
        field.expression,
        { kind: 'summary', rows: filledRows, env: envValues, summary, customFunctions },
        { functionSources, formulaColumns: formulaColumnKeys },
        label,
      );
    }
    visiting.delete(label);
    summaryMemo.set(label, causes);
    return causes;
  }

  return { rowCauses, summaryCauses };
}

/** The root cause a cell shows: its kind follows the cell's own error kind. */
function toRootCause(node: ComputedTraceNode, causes: Causes, cellRow: number | null, name: string | null): TraceRootCause {
  const error = node.error!;
  if (error.kind === 'awaiting-input') {
    const waitingFor = [...new Set(causes.missing.map((m) => m.describe(cellRow)))];
    return { kind: 'waiting', waitingFor: waitingFor.length > 0 ? waitingFor : [error.message], errors: [] };
  }
  return {
    kind: 'error',
    waitingFor: [],
    errors: causes.errors.length > 0 ? causes.errors : [{ label: node.label, name, message: error.message }],
  };
}

// ── Public entry point ───────────────────────────────────────────────────

/**
 * Traces every formula column, every summary field, and every report-block
 * cell of one record, splicing cross-references so the result is fully
 * navigable without a separate lookup step.
 *
 * Mirrors `evaluateMockup`'s ordering exactly (Phase 49G's pre-row summary
 * fields, then rows, then summary fields, then report blocks — ADR-017 D4's
 * stated reason: blocks may read `col_*`
 * aggregates over measurement rows and `SUMMARY_*`, so both must be final
 * first) via the same public `validateColumnFormulas`/`topologicalSort`
 * functions, so the two can never evaluate things in a different order.
 *
 * Does not read Firestore and does not evaluate anything itself — every
 * number comes from `traceExpression`, which runs the SAME `evaluateNode`
 * recursion `evaluate` does (Phase 32). Values are therefore identical to
 * what `evaluateMockup` would produce for the same inputs; this is
 * observation, not a second calculation engine.
 */
export function traceRecord(input: TraceRecordInput): RecordTrace {
  const { template, rows, env, standardsById = {}, standardIdentityById = {}, blockRows = {}, formatDisplay } = input;
  const names = withRecordStandardNames(input.names, env, template);
  const { bindings: customFunctions, sources: functionSources } = buildCustomFunctions(template);
  const baseShape = buildShape(template);
  const standardColumnKey = findStandardColumnKey(template);

  const formulaColumns = rowFormulaColumns(template);
  const { evaluationOrder } = validateColumnFormulas(
    formulaColumns.map((f) => ({ column: f.column, source: f.source })),
    baseShape,
  );
  const formulaColumnKeys = formulaColumns.map((f) => f.column);

  // Phase 49G: the summary fields the rows read, first — as evaluateMockup does.
  const preRow = tracePreRowSummaryFields(
    template,
    rows,
    env,
    customFunctions,
    functionSources,
    formulaColumnKeys,
    names,
    formatDisplay,
  );

  const sourceByColumn = new Map(formulaColumns.map((f) => [f.column, f.source]));
  const preRowFailed = new Map<string, FailureKind>();
  for (const [label, node] of preRow.traces) {
    if (node.error) preRowFailed.set(label, node.error.kind);
  }

  const rowDataForSummary: Array<Record<string, CellValue>> = [];
  const tracedRows: TracedRow[] = [];
  const traceRows: RecordTraceRows = rows.map((rawRow, rowIndex) => {
    // Phase 49L (L1): a blank row is not evaluated, as in evaluateMockup.
    if (isRowEmpty(template, rawRow as RecordRow)) {
      const traces = traceBlankRow(formulaColumns, evaluationOrder, names);
      rowDataForSummary.push({ ...rawRow });
      tracedRows.push({ rowIndex, blank: true, rowData: { ...rawRow }, std: null, traces, cascaded: new Set() });
      return traces;
    }
    const selectedStandardId = standardColumnKey ? rawRow[standardColumnKey] : null;
    const source: StandardVariableSource | undefined =
      typeof selectedStandardId === 'string' && selectedStandardId ? standardsById[selectedStandardId] : undefined;
    const std = source ? buildStandardVariables(source) : null;
    const standardIdentity =
      typeof selectedStandardId === 'string' && selectedStandardId
        ? (standardIdentityById[selectedStandardId] ?? null)
        : null;

    const { rowData, traces, cascaded } = traceRow(
      formulaColumns,
      evaluationOrder,
      rawRow,
      env,
      std,
      customFunctions,
      functionSources,
      rowIndex,
      standardIdentity,
      names,
      formatDisplay,
      preRow.rowSummary,
      preRow.traces,
      preRowFailed,
    );
    rowDataForSummary.push(rowData);
    tracedRows.push({ rowIndex, blank: false, rowData, std, traces, cascaded });
    return traces;
  });

  // Phase 49K: as evaluateMockup, summaries and blocks read only the rows that
  // hold data. Aggregates number their inputs within this filtered list, so
  // they are spliced against the matching row traces and their entered inputs
  // mapped back to the record's own row numbers.
  const filledIndex = rows.map((_, index) => index).filter((index) => !isRowEmpty(template, rows[index] as RecordRow));
  const filledRowData = filledIndex.map((index) => rowDataForSummary[index]);
  const filledRowScopes = filledIndex.map((index) => traceRows[index]);

  // Phase 49K correction: which formula columns failed in the filled rows, and
  // how. Phase 49L: traceRow already gives each row node the cells' kind.
  const failedColumnKinds = new Map<string, FailureKind>();
  for (const scope of filledRowScopes) {
    for (const column of evaluationOrder) {
      const error = scope[column]?.error;
      if (error) mergeFailureKind(failedColumnKinds, column, error.kind);
    }
  }

  const { summaryValues, traces: summaryTraceMap } = traceSummaryFields(
    template,
    filledRowData,
    env,
    customFunctions,
    functionSources,
    formulaColumnKeys,
    filledRowScopes,
    names,
    formatDisplay,
    preRow,
    filledIndex,
    failedColumnKinds,
  );

  const blocks = traceBlocks(
    template,
    blockRows,
    filledRowData,
    env,
    summaryValues,
    customFunctions,
    functionSources,
    formulaColumnKeys,
    filledRowScopes,
    summaryTraceMap,
    baseShape,
    names,
    formatDisplay,
    filledIndex,
  );

  // Phase 49L (L2): every failed row cell and summary field says why.
  const labels = causeLabels(template);
  const causes = createCauseFinder({
    template,
    labels,
    rawRows: rows,
    rows: tracedRows,
    filledIndex,
    sourceByColumn,
    formulaColumnKeys,
    env,
    customFunctions,
    functionSources,
    rowSummary: preRow.rowSummary,
    summaryValues,
    summaryTraces: summaryTraceMap,
  });
  for (const row of tracedRows) {
    if (row.blank) continue;
    for (const [column, node] of Object.entries(row.traces)) {
      if (!node.error) continue;
      const name = labels.columns.get(column) ?? null;
      traceRows[row.rowIndex][column] = { ...node, rootCause: toRootCause(node, causes.rowCauses(row.rowIndex, column), row.rowIndex, name) };
    }
  }

  const summary: RecordTraceSummary = {};
  for (const [label, node] of summaryTraceMap) {
    summary[label.slice('SUMMARY_'.length)] = node.error
      ? { ...node, rootCause: toRootCause(node, causes.summaryCauses(label), null, labels.fields.get(label) ?? null) }
      : node;
  }

  return { rows: traceRows, summary, blocks };
}

// ── Reference-standard identity adapters ─────────────────────────────────

/** Parses an equipment record's ISO date field, or null when unset/invalid — mirrors referenceStandardVariables.ts's own helper, string-returning for the JSON-safe trace type. */
function toIsoOrNull(iso: string | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * Builds `TraceStandardIdentity` from a DRAFT record's live picker option
 * (`referenceStandardOptions.ts`'s `StandardOption` — full `EquipmentRecord`
 * + `ConversionEquation`, since a draft has not snapshotted anything yet).
 */
export function standardIdentityFromEquipment(
  equipment: EquipmentRecord,
  equation: ConversionEquation,
): TraceStandardIdentity {
  return {
    equipmentId: equipment.id,
    equationId: equation.id,
    displayName: `${equipment.name} — ${equation.name}`,
    equipmentCode: equipment.id,
    serialNumber: equipment.serialNumber ?? null,
    calibrationDate: toIsoOrNull(equipment.lastCalibrationDate),
    dueDate: toIsoOrNull(equipment.nextCalibrationDate),
  };
}

/**
 * Builds `TraceStandardIdentity` from a COMMITTED-OR-LATER record's frozen
 * `standardSnapshots` entry (ADR-013 D6 / ADR-014 D6) — this is the one that
 * actually matters for a signed certificate, since a committed record must
 * replay from its snapshot, never from live equipment data (D6).
 */
export function standardIdentityFromSnapshot(snapshot: ReferenceStandardSnapshot): TraceStandardIdentity {
  return {
    equipmentId: snapshot.equipmentId,
    equationId: snapshot.equationId,
    displayName: snapshot.displayName,
    equipmentCode: snapshot.equipmentCode,
    serialNumber: snapshot.serialNumber ?? null,
    calibrationDate: snapshot.calibrationDate ? new Date(snapshot.calibrationDate).toISOString() : null,
    dueDate: snapshot.dueDate ? new Date(snapshot.dueDate).toISOString() : null,
  };
}
