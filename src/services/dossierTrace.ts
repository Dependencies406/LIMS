/**
 * dossierTrace.ts
 *
 * Phase 79A (ADR-018 D3, owner ruling R16): the Calculation Trace a Validation
 * Dossier stores, "one line per formula".
 *
 * WHY A CUT. `traceRecord` splices every reference to another formula column
 * or summary field with that value's own whole subtree, so the same working is
 * repeated wherever it is read. For Reference Case no. 1 the fully expanded
 * trace is about 9.4 MB for its two directions, and a Firestore document holds
 * at most 1 MiB. Every row cell and every summary field already holds its own
 * line, so a reference to one needs only its value and the name of the entry
 * that holds its line.
 *
 * THE CUT. Every row cell and summary field keeps its own node. Inside it,
 * every COMPUTED input whose label is a formula-column key of the template or
 * a summary-field label (`SUMMARY_<id>`) becomes a leaf: every field of that
 * node except `expression`, `substituted`, `inputs` and `notEvaluated`, plus
 * `ref`, the entry that holds its own line. The cut goes by label: after
 * splicing, a reference carries the origin of the value it reads, not
 * `reference`.
 *
 * WHERE A REF POINTS (checked on the code and on case no. 1, Phase 79A):
 *   - A formula column read by a row formula is the same row's cell: column
 *     aggregates are refused in column formulas (evaluator.ts), so a row's tree
 *     reads no other row.
 *   - A formula column inside a column aggregate (summary fields) is the row at
 *     its position among the aggregate's inputs. Such an input carries no row
 *     index of its own; position i is the i-th row that holds data, because an
 *     aggregate never skips a row (evaluator.ts, "aggregates do NOT skip
 *     empties") and traceRecord splices input i from that row. Position i is
 *     row i only when no row is blank, so an aggregate whose input count differs
 *     from the number of rows is refused. (A Reference Case holds no blank row:
 *     runReferenceCase refuses one.)
 *   - `SUMMARY_<id>` is the summary entry `<id>`: the trace's summary is keyed
 *     by field id, without the prefix.
 * Anything else is refused (an Error naming where), never guessed. Last, every
 * leaf's ref is looked up in the result: the entry must exist and hold the same
 * value (===), or the whole trace is refused.
 *
 * Pure: no Firestore, no evaluation, no arithmetic. It only copies and cuts.
 */

import type { ComputedTraceNode, TraceNode } from '../modules/recorder/formula';
import type { RecorderTemplate } from '../types';
import type { RecordTrace, TraceRootCause } from './recordCalculationTrace';

/** The entry that holds a cut reference's own line: `rows[rowIndex][key]`, or `summary[key]` (a field id). */
export type DossierTraceRef = { kind: 'row'; rowIndex: number; key: string } | { kind: 'summary'; key: string };

/** A computed input cut to one line: every field of its node except expression, substituted, inputs and notEvaluated. */
export type DossierTraceLeaf = Omit<ComputedTraceNode, 'expression' | 'substituted' | 'inputs' | 'notEvaluated'> & {
  ref: DossierTraceRef;
};

/**
 * A computed node kept whole, its inputs flattened: a row cell or summary field
 * (with `rootCause` when it has one), or an input outside the cut set - a custom
 * function call, a column aggregate, a compound argument.
 */
export type DossierComputedNode = Omit<ComputedTraceNode, 'inputs'> & {
  inputs: DossierTraceNode[];
  rootCause?: TraceRootCause;
};

export type DossierTraceNode = Exclude<TraceNode, ComputedTraceNode> | DossierComputedNode | DossierTraceLeaf;

/** What a dossier's trace document holds (as JSON text): one direction of one case. */
export interface DossierTrace {
  rows: Array<Record<string, DossierComputedNode>>;
  summary: Record<string, DossierComputedNode>;
}

interface CutSet {
  /** Formula-column keys, `${sectionId}_${columnId}`, as traceRecord takes them (type 'formula' with an expression). */
  columns: Set<string>;
  /** `SUMMARY_<id>` -> `<id>`. */
  summaryIdByLabel: Map<string, string>;
}

interface Scope {
  cut: CutSet;
  rowCount: number;
  /** The row whose cell is being flattened; null inside a summary field. */
  row: number | null;
  /** Where, for a refusal: e.g. "row 3, M_F1" or "summary field FN". */
  where: string;
}

/**
 * The one-line-per-formula form of `trace` (see the file header). Throws when a
 * cut reference cannot be pointed at exactly one entry holding its value, or
 * when the trace holds report-block cells (a Reference Case refuses table
 * blocks, so there is nowhere to store them).
 */
export function flattenRecordTrace(template: RecorderTemplate, trace: RecordTrace): DossierTrace {
  const blockIds = Object.keys(trace.blocks);
  if (blockIds.length > 0) {
    throw new Error(
      `The trace holds report-block cells (${blockIds.join(', ')}); a validation record trace stores row cells and summary fields only.`,
    );
  }
  const cut = cutSetOf(template);
  const rowCount = trace.rows.length;
  const rows = trace.rows.map((cells, row) =>
    mapRecord(cells, (node, key) => keepNode(node, { cut, rowCount, row, where: `row ${row}, ${key}` })),
  );
  const summary = mapRecord(trace.summary, (node, key) =>
    keepNode(node, { cut, rowCount, row: null, where: `summary field ${key}` }),
  );
  const result: DossierTrace = { rows, summary };
  checkRefs(result);
  return result;
}

function cutSetOf(template: RecorderTemplate): CutSet {
  const columns = new Set<string>();
  for (const section of template.sections) {
    for (const column of section.columns) {
      if (column.type === 'formula' && column.expression) columns.add(`${section.id}_${column.id}`);
    }
  }
  return {
    columns,
    summaryIdByLabel: new Map(template.summaryFields.map((field): [string, string] => [`SUMMARY_${field.id}`, field.id])),
  };
}

/** A computed node kept whole, its inputs flattened. A column aggregate's inputs are rows, by position. */
function keepNode(node: ComputedTraceNode & { rootCause?: TraceRootCause }, scope: Scope): DossierComputedNode {
  if (node.origin.kind === 'column-aggregate') {
    const aggregate = node;
    return {
      ...node,
      inputs: node.inputs.map((input, position) => aggregateInput(input, position, aggregate, scope)),
    };
  }
  return { ...node, inputs: node.inputs.map((input) => flattenInput(input, scope)) };
}

function flattenInput(input: TraceNode, scope: Scope): DossierTraceNode {
  if (input.provenance !== 'computed') return input;
  if (scope.cut.columns.has(input.label)) {
    if (scope.row === null) {
      throw new Error(
        `Trace of ${scope.where}: the formula column '${input.label}' is read outside a column aggregate, ` +
          'so it names no single row. The trace cannot be cut.',
      );
    }
    return leafOf(input, { kind: 'row', rowIndex: scope.row, key: input.label });
  }
  const summaryId = scope.cut.summaryIdByLabel.get(input.label);
  if (summaryId !== undefined) return leafOf(input, { kind: 'summary', key: summaryId });
  return keepNode(input, scope);
}

/** Input `position` of a column aggregate: one value per row that holds data, in row order. */
function aggregateInput(input: TraceNode, position: number, aggregate: ComputedTraceNode, scope: Scope): DossierTraceNode {
  if (input.provenance !== 'computed') return input;
  if (aggregate.inputs.length !== scope.rowCount) {
    throw new Error(
      `Trace of ${scope.where}: '${aggregate.label}' has ${aggregate.inputs.length} inputs but the trace has ` +
        `${scope.rowCount} rows, so its input ${position} names no single row. The trace cannot be cut.`,
    );
  }
  return flattenInput(input, { ...scope, row: position });
}

function leafOf(node: ComputedTraceNode, ref: DossierTraceRef): DossierTraceLeaf {
  const { expression, substituted, inputs, notEvaluated, ...kept } = node;
  return { ...kept, ref };
}

// -- The last check: every ref names an entry holding the same value ----------------

function checkRefs(trace: DossierTrace): void {
  trace.rows.forEach((cells, row) => {
    for (const [key, node] of Object.entries(cells)) checkNode(trace, node, `row ${row}, ${key}`);
  });
  for (const [key, node] of Object.entries(trace.summary)) checkNode(trace, node, `summary field ${key}`);
}

function checkNode(trace: DossierTrace, node: DossierTraceNode, where: string): void {
  if (node.provenance !== 'computed') return;
  if ('ref' in node) {
    const { ref } = node;
    const named = ref.kind === 'row' ? `row ${ref.rowIndex}, ${ref.key}` : `summary field ${ref.key}`;
    const holder = ref.kind === 'row' ? trace.rows[ref.rowIndex] : trace.summary;
    const entry = holder !== undefined && Object.hasOwn(holder, ref.key) ? holder[ref.key] : undefined;
    if (entry === undefined) {
      throw new Error(`Trace of ${where}: '${node.label}' points at ${named}, which the trace does not hold.`);
    }
    if (entry.value !== node.value) {
      throw new Error(
        `Trace of ${where}: '${node.label}' holds ${String(node.value)} but ${named} holds ${String(entry.value)}.`,
      );
    }
    return;
  }
  for (const input of node.inputs) checkNode(trace, input, where);
}

function mapRecord<T, U>(record: Record<string, T>, map: (value: T, key: string) => U): Record<string, U> {
  return Object.fromEntries(Object.entries(record).map(([key, value]): [string, U] => [key, map(value, key)]));
}
