/**
 * Phase 80F — the calculation inventory of a Recorder Template (V5 step 1).
 *
 * Lists, as plain data, every value a template calculates (custom functions,
 * summary fields, section formula columns), the order the record calculation
 * (`evaluateMockup`) computes them in, what each one reads, and every branch
 * (ternary) it contains. No formula is evaluated here: which branches an input
 * set goes through is Phase 80G.
 *
 * Parsing is exactly the app's: columns and summary fields with
 * `parseExpression(expression)`; a custom function with
 * `parseFunctionDefinition(customFunctionToSource(fn)).body`, so a ternary's
 * line/column is the one the evaluator sees (a function body is on line 2).
 *
 * Text blocks are not part of the inventory (V10). A ternary counts as one
 * branch point with two outcomes; the sub-conditions of and / or are not
 * counted (V19).
 */

import type { NumberFormat, RecorderTemplate } from '../../types';
import {
  isBuiltin,
  isColumnAggregate,
  parseExpression,
  parseFunctionDefinition,
  topologicalSort,
  validateColumnFormulas,
  walk,
} from '../../modules/recorder/formula';
import type { ExpressionNode, Position, TemplateShape } from '../../modules/recorder/formula';
import { customFunctionToSource, preRowSummaryIds } from '../recorderTemplateValidation';

export type InventoryItemKind = 'function' | 'summary' | 'column';
export type InventoryStage = 'function' | 'pre-row-summary' | 'column' | 'summary';

export interface InventoryTernary {
  /** 0-based, in walk() pre-order over this item's AST. */
  index: number;
  /** The CONDITION's position (1-based), in the source the app parses. */
  line: number;
  column: number;
}

export interface InventoryReads {
  formulaColumns: string[];
  inputColumns: string[];
  summaries: string[];
  functions: string[];
  other: string[];
}

export interface InventoryItem {
  kind: InventoryItemKind;
  /** 'M_SQ', 'SUMMARY_FN', or the function name. */
  key: string;
  /** Column id, summary id, or function name. */
  id: string;
  /** Column / summary label; the function name for a function. */
  label: string;
  /** Exactly as stored on the template (never re-printed). */
  expression: string;
  /** The expression with each column / summary-field name replaced by `[label]`. */
  readable: string;
  /** Set on the template; null when absent; always null for a function. */
  numberFormat: NumberFormat | null;
  /** Function only; [] otherwise. */
  params: string[];
  /** Each list sorted, without duplicates. */
  reads: InventoryReads;
  ternaries: InventoryTernary[];
  stage: InventoryStage;
  /** 0-based position in items. */
  order: number;
}

export interface CalculationInventory {
  templateId: string;
  templateName: string;
  templateVersion: number | null;
  items: InventoryItem[];
  counts: {
    formulaColumns: number;
    summaryFields: number;
    customFunctions: number;
    ternariesInFormulas: number;
    ternariesInFunctions: number;
    branchOutcomes: number;
    withNumberFormat: number;
  };
  /** Anything the inventory could not place. */
  issues: string[];
}

/** An item before its stage and order are known. */
type Draft = Omit<InventoryItem, 'stage' | 'order'> & { ast: ExpressionNode | null };

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function sortedUnique(values: Iterable<string>): string[] {
  return [...new Set(values)].sort();
}

function ternariesOf(ast: ExpressionNode | null): InventoryTernary[] {
  const ternaries: InventoryTernary[] = [];
  if (!ast) return ternaries;
  walk(ast, (node) => {
    if (node.type === 'Ternary') {
      ternaries.push({
        index: ternaries.length,
        line: node.condition.position.line,
        column: node.condition.position.column,
      });
    }
  });
  return ternaries;
}

/** Offset of a lexer position in `source` (lines split on '\n', columns in UTF-16 units). */
function offsetOf(source: string, position: Position): number {
  let offset = 0;
  for (let line = 1; line < position.line; line += 1) {
    const next = source.indexOf('\n', offset);
    if (next < 0) return -1;
    offset = next + 1;
  }
  return offset + position.column - 1;
}

export function buildCalculationInventory(template: RecorderTemplate): CalculationInventory {
  const issues: string[] = [];

  // ── Names, as the app builds them (recorderTemplateMockup.ts:151-163, :353-357) ──
  const columnLabels = new Map<string, string>();
  const formulaColumnKeys = new Set<string>();
  const formulaColumnList: Array<{ column: string; source: string }> = [];
  const columnInfo = new Map<string, { id: string; label: string; numberFormat: NumberFormat | null }>();
  for (const section of template.sections) {
    for (const column of section.columns) {
      const key = `${section.id}_${column.id}`;
      columnLabels.set(key, column.label);
      if (column.type === 'formula' && column.expression) {
        formulaColumnKeys.add(key);
        formulaColumnList.push({ column: key, source: column.expression });
        columnInfo.set(key, {
          id: column.id,
          label: column.label,
          numberFormat: column.numberFormat ? { ...column.numberFormat } : null,
        });
      }
    }
  }
  const summaryIds = new Set(template.summaryFields.map((f) => f.id));
  const summaryLabels = new Map(template.summaryFields.map((f) => [`SUMMARY_${f.id}`, f.label]));
  const functionNames = new Set(template.customFunctions.map((f) => f.name));

  for (const block of template.reportBlocks ?? []) {
    if (block.kind !== 'table') continue;
    for (const column of block.columns) {
      if (column.type === 'formula') {
        issues.push(
          `Table-block formula column ${block.id}_${column.id} is not in the inventory (report blocks are not listed).`,
        );
      }
    }
  }

  // ── Reads: what each item's AST names (Task 2a) ──
  const readsOf = (ast: ExpressionNode | null, params: string[], itemKey: string): InventoryReads => {
    const formulaColumns: string[] = [];
    const inputColumns: string[] = [];
    const summaries: string[] = [];
    const functions: string[] = [];
    const other: string[] = [];
    if (ast) {
      walk(ast, (node) => {
        if (node.type === 'Identifier') {
          const name = node.name;
          if (params.includes(name)) return;
          if (formulaColumnKeys.has(name)) formulaColumns.push(name);
          else if (columnLabels.has(name)) inputColumns.push(name);
          else if (name.startsWith('SUMMARY_') && summaryIds.has(name.slice('SUMMARY_'.length))) summaries.push(name);
          else {
            if (name.startsWith('SUMMARY_')) {
              issues.push(`${itemKey} reads ${name}, which names no summary field of this template.`);
            }
            other.push(name);
          }
        } else if (node.type === 'Call') {
          if (functionNames.has(node.callee)) functions.push(node.callee);
          else if (!isBuiltin(node.callee) && !isColumnAggregate(node.callee)) {
            issues.push(`${itemKey} calls ${node.callee}(), which is neither a custom function of this template nor a built-in.`);
          }
        }
      });
    }
    return {
      formulaColumns: sortedUnique(formulaColumns),
      inputColumns: sortedUnique(inputColumns),
      summaries: sortedUnique(summaries),
      functions: sortedUnique(functions),
      other: sortedUnique(other),
    };
  };

  // ── Readable form (Task 3): cut at each Identifier's position in the stored text ──
  const readableOf = (expression: string, ast: ExpressionNode | null, itemKey: string): string => {
    if (!ast) return expression;
    const cuts: Array<{ start: number; end: number; text: string }> = [];
    walk(ast, (node) => {
      if (node.type !== 'Identifier') return;
      const label = columnLabels.get(node.name) ?? summaryLabels.get(node.name);
      if (label === undefined) return;
      const start = offsetOf(expression, node.position);
      const end = start + node.name.length;
      if (start < 0 || expression.slice(start, end) !== node.name) {
        issues.push(
          `${itemKey}: ${node.name} at line ${node.position.line}, column ${node.position.column} was not found in the stored text; left as written.`,
        );
        return;
      }
      cuts.push({ start, end, text: `[${label}]` });
    });
    cuts.sort((a, b) => b.start - a.start);
    let readable = expression;
    for (const cut of cuts) readable = readable.slice(0, cut.start) + cut.text + readable.slice(cut.end);
    return readable;
  };

  // ── Drafts: parse exactly as the app does (rule b) ──
  const functionDrafts = new Map<string, Draft>();
  for (const fn of template.customFunctions) {
    let ast: ExpressionNode | null = null;
    try {
      ast = parseFunctionDefinition(customFunctionToSource(fn)).body;
    } catch (error) {
      issues.push(`Custom function ${fn.name} does not parse: ${errorMessage(error)}`);
    }
    functionDrafts.set(fn.name, {
      kind: 'function',
      key: fn.name,
      id: fn.name,
      label: fn.name,
      expression: fn.expression,
      readable: fn.expression,
      numberFormat: null,
      params: [...fn.params],
      reads: readsOf(ast, fn.params, fn.name),
      ternaries: ternariesOf(ast),
      ast,
    });
  }

  const parseOrIssue = (expression: string, key: string): ExpressionNode | null => {
    try {
      return parseExpression(expression);
    } catch (error) {
      issues.push(`${key} does not parse: ${errorMessage(error)}`);
      return null;
    }
  };

  const summaryDrafts = new Map<string, Draft>();
  for (const field of template.summaryFields) {
    const key = `SUMMARY_${field.id}`;
    const ast = parseOrIssue(field.expression, key);
    summaryDrafts.set(field.id, {
      kind: 'summary',
      key,
      id: field.id,
      label: field.label,
      expression: field.expression,
      readable: readableOf(field.expression, ast, key),
      numberFormat: field.numberFormat ? { ...field.numberFormat } : null,
      params: [],
      reads: readsOf(ast, [], key),
      ternaries: ternariesOf(ast),
      ast,
    });
  }

  const columnDrafts = new Map<string, Draft>();
  for (const { column: key, source } of formulaColumnList) {
    const info = columnInfo.get(key)!;
    const ast = parseOrIssue(source, key);
    columnDrafts.set(key, {
      kind: 'column',
      key,
      id: info.id,
      label: info.label,
      expression: source,
      readable: readableOf(source, ast, key),
      numberFormat: info.numberFormat,
      params: [],
      reads: readsOf(ast, [], key),
      ternaries: ternariesOf(ast),
      ast,
    });
  }

  // ── Order (Task 2b) ──
  const ordered: Array<{ draft: Draft; stage: InventoryStage }> = [];
  const placeAll = (keys: string[], drafts: Map<string, Draft>, stage: InventoryStage) => {
    for (const key of keys) {
      const draft = drafts.get(key);
      if (draft) ordered.push({ draft, stage });
    }
  };

  // 1. Functions: callees before callers.
  const functionEdges = new Map<string, string[]>();
  for (const [name, draft] of functionDrafts) functionEdges.set(name, draft.reads.functions);
  const functionNamesInOrder = template.customFunctions.map((f) => f.name);
  const functionSort = topologicalSort(functionNamesInOrder, functionEdges);
  if (functionSort.cycle) issues.push(`Custom functions call each other in a loop: ${functionSort.cycle.join(' → ')}.`);
  const functionOrder = [
    ...functionSort.order,
    ...functionNamesInOrder.filter((name) => !functionSort.order.includes(name)),
  ];
  placeAll(firstOccurrences(functionOrder), functionDrafts, 'function');

  // Summary edges as evaluateMockup builds them (:363-377): SUMMARY_* naming an existing field.
  const summaryEdges = new Map<string, string[]>();
  for (const [id, draft] of summaryDrafts) {
    summaryEdges.set(id, draft.reads.summaries.map((name) => name.slice('SUMMARY_'.length)));
  }

  // 2. Pre-row summary fields, sorted among themselves (:397-400).
  const preRowIds = preRowSummaryIds(template);
  const preRowSort = topologicalSort(preRowIds, summaryEdges);
  if (preRowSort.cycle) issues.push(`Pre-row summary fields read each other in a loop: ${preRowSort.cycle.join(' → ')}.`);
  const preRowOrder = firstOccurrences([...preRowSort.order, ...preRowIds.filter((id) => !preRowSort.order.includes(id))]);
  const preRowPlaced = new Set(preRowOrder.filter((id) => summaryDrafts.has(id)));
  placeAll(preRowOrder, summaryDrafts, 'pre-row-summary');

  // 3. Formula columns in validateColumnFormulas(...).evaluationOrder (:358).
  const shape: TemplateShape = {
    columns: [...columnLabels.keys()],
    roundCount: template.roundCount,
    summaryFieldIds: template.summaryFields.map((f) => f.id),
    customFunctions: template.customFunctions.map((f) => ({ name: f.name, params: f.params })),
    // evaluationOrder does not depend on this (it reads only the parse tree); the
    // app passes rowVisibleSummaryIds, which this module may not import.
    rowSummaryIds: preRowIds,
  };
  const { evaluationOrder } = validateColumnFormulas(formulaColumnList, shape);
  const columnEdges = new Map<string, string[]>();
  for (const [key, draft] of columnDrafts) columnEdges.set(key, draft.reads.formulaColumns);
  const columnSort = topologicalSort(
    formulaColumnList.map((f) => f.column),
    columnEdges,
  );
  if (columnSort.cycle) issues.push(`Formula columns depend on each other in a loop: ${columnSort.cycle.join(' → ')}.`);
  const missingColumns = formulaColumnList.map((f) => f.column).filter((key) => !evaluationOrder.includes(key));
  if (missingColumns.length > 0) {
    issues.push(`Formula columns the app never computes (left out of its evaluation order): ${missingColumns.join(', ')}.`);
  }
  placeAll(firstOccurrences([...evaluationOrder, ...missingColumns]), columnDrafts, 'column');
  for (const [key, draft] of columnDrafts) {
    for (const name of draft.reads.summaries) {
      if (!preRowPlaced.has(name.slice('SUMMARY_'.length))) {
        issues.push(`${key} reads ${name}, which is not computed before the rows (not a pre-row summary field).`);
      }
    }
  }

  // 4. The other summary fields, topologically sorted on SUMMARY_* references (:378-381, :497-504).
  const summaryIdsInOrder = template.summaryFields.map((f) => f.id);
  const summarySort = topologicalSort(summaryIdsInOrder, summaryEdges);
  if (summarySort.cycle) issues.push(`Summary fields read each other in a loop: ${summarySort.cycle.join(' → ')}.`);
  const summaryOrder = firstOccurrences([
    ...summarySort.order,
    ...summaryIdsInOrder.filter((id) => !summarySort.order.includes(id)),
  ]).filter((id) => !preRowPlaced.has(id));
  placeAll(summaryOrder, summaryDrafts, 'summary');

  // ── Assemble ──
  const items: InventoryItem[] = ordered.map(({ draft, stage }, order) => {
    const { ast: _ast, ...rest } = draft;
    void _ast;
    return { ...rest, stage, order };
  });

  const ternariesIn = (kinds: InventoryItemKind[]) =>
    items.filter((i) => kinds.includes(i.kind)).reduce((sum, i) => sum + i.ternaries.length, 0);
  const ternariesInFormulas = ternariesIn(['column', 'summary']);
  const ternariesInFunctions = ternariesIn(['function']);

  return {
    templateId: template.id,
    templateName: template.name,
    templateVersion: typeof template.version === 'number' ? template.version : null,
    items,
    counts: {
      formulaColumns: items.filter((i) => i.kind === 'column').length,
      summaryFields: items.filter((i) => i.kind === 'summary').length,
      customFunctions: items.filter((i) => i.kind === 'function').length,
      ternariesInFormulas,
      ternariesInFunctions,
      branchOutcomes: 2 * (ternariesInFormulas + ternariesInFunctions),
      withNumberFormat: items.filter((i) => i.numberFormat !== null).length,
    },
    issues: [...new Set(issues)],
  };
}

/** Keeps the first occurrence of each name. */
function firstOccurrences(keys: string[]): string[] {
  return [...new Set(keys)];
}
