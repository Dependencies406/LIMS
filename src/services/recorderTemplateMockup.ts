/**
 * recorderTemplateMockup.ts
 *
 * Evaluates author-entered sample data against a RecorderTemplate exactly the
 * way real recording will: formula columns row-by-row in dependency order,
 * then summary fields once over all rows, in dependency order.
 *
 * Phase 49G: a summary field built only from typed data that a column formula
 * reads (`preRowSummaryIds`) is evaluated FIRST, over the rows that hold data,
 * so the rows can read it; the summary pass then reuses that same result.
 *
 * Phase 49K: every summary field and report block reads only the rows that
 * hold data (`isRowEmpty`), as commit does, and a summary that fails only
 * because another summary failed says so with that one's kind
 * (`resolveSummaryError`). recordCalculationTrace.ts mirrors both.
 *
 * Phase 49L: a blank row's formula cells are `{ value: null }` — not
 * evaluated, so they show nothing.
 *
 * Phase 50D2: report TEXT blocks are filled last, after the table blocks
 * (`texts`), through the same evaluator in block context marked as a text
 * placeholder.
 *
 * Phase 62: a summary field's record-page `warning` is filled the same way,
 * after the text blocks, when that field's value is exactly 1 (`warnings`).
 *
 * This is the "template mockup / test harness" of draft requirement 3 — it
 * reuses the Phase 3 interpreter directly (parse, evaluate, topologicalSort,
 * walk) and contains no arithmetic or parsing of its own.
 */

import type { RecordRow, RecorderTemplate } from '../types';
import {
  evaluate,
  parseExpression,
  parseFunctionDefinition,
  topologicalSort,
  validateColumnFormulas,
  walk,
  type BlockEvaluationContext,
  type CellValue,
  type CustomFunctionBinding,
  type FormulaValue,
  type TemplateShape,
} from '../modules/recorder/formula';
import { customFunctionToSource, preRowSummaryIds, rowVisibleSummaryIds } from './recorderTemplateValidation';
import { buildStandardVariables, type StandardVariableSource } from './referenceStandardVariables';
import { interpolateBlockText, type InterpolationResult } from './reportBlockText';

/**
 * The reference standards a record's rows may point at (ADR-013 D4), keyed by
 * document id. At commit this is the SNAPSHOT map, never the live documents
 * (D6) — that substitution is the whole point of the snapshot.
 */
export type StandardsById = Record<string, StandardVariableSource>;

/**
 * The row key of the template's `standard` column, or null when the template
 * has none. Templates carry at most one meaningful standard column — one
 * standard per calibration point (D3) — so if an author somehow defines
 * several, the first in section/column order wins and the rest are ordinary
 * text columns as far as STD_* is concerned.
 */
export function findStandardColumnKey(template: RecorderTemplate): string | null {
  for (const section of template.sections) {
    for (const column of section.columns) {
      if (column.type === 'standard') return `${section.id}_${column.id}`;
    }
  }
  return null;
}

/**
 * Phase 21 Task 1a: a row where every INPUT column is empty is a row the
 * technician never used, not incomplete data — `calibrationRecordService`'s
 * `commitRecord` drops such rows before evaluation ever sees them, so they
 * neither block commit nor get counted into a `col_*` summary aggregate.
 * "Input column" means anything the technician can type or pick — text,
 * number, selection, standard; `formula` columns are computed, never input,
 * so they take no part in this check. A row with ANY input value is a REAL
 * row and is unaffected by this — it still gets fully validated (ADR-010's
 * strict empty semantics are not weakened for it).
 */
export function isRowEmpty(template: RecorderTemplate, row: RecordRow): boolean {
  for (const section of template.sections) {
    for (const column of section.columns) {
      if (column.type === 'formula') continue;
      const value = row[`${section.id}_${column.id}`];
      if (value !== null && value !== undefined && value !== '') return false;
    }
  }
  return true;
}

export interface MockupCellResult {
  value: FormulaValue | null;
  error?: { kind: 'awaiting-input' | 'invalid-computation'; message: string };
}

export interface MockupResult {
  rows: Array<Record<string, MockupCellResult>>;
  /** Keyed by summary field id (without the SUMMARY_ prefix). */
  summary: Record<string, MockupCellResult>;
  /**
   * ADR-017 — evaluated report blocks, keyed by block id, each an array of
   * that block's OWN rows (its own row axis, not calibration points). Empty
   * for a template with no blocks, so every pre-ADR-017 caller is unaffected.
   */
  blocks: Record<string, Array<Record<string, MockupCellResult>>>;
  /**
   * Phase 50D2 — every report TEXT block, filled, keyed by block id: its text
   * with each `{…}` replaced by a value or an `[unresolved: …]` marker, and
   * the expressions that became markers. Absent for a template with no text
   * block, so its result is exactly what it was before 50D2 (D7; the 49G
   * byte-identical guard checks this).
   */
  texts?: Record<string, InterpolationResult>;
  /**
   * Phase 62 — each summary field's record-page warning that is showing,
   * filled, keyed by summary field id: an entry only where the field's value
   * is exactly the number 1. Absent for a template with no warning, so its
   * result is exactly what it was before 62 (the 49G guard checks this).
   */
  warnings?: Record<string, InterpolationResult>;
}

/** A block's typed cells, keyed by block id then `BLOCKID_COLUMNID`. */
export type BlockRowsInput = Record<string, Array<Record<string, CellValue>>>;

/**
 * Phase 50D2: what the text blocks' DIR_NAME, DIR_UNIT and UUC_UNIT read —
 * supplied by the caller, never put in the env map, so no column or summary
 * formula can see them.
 */
export type ReportTextNames = NonNullable<BlockEvaluationContext['textPlaceholder']>;

function buildCustomFunctions(template: RecorderTemplate): Record<string, CustomFunctionBinding> {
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

function toCellResult(value: FormulaValue): MockupCellResult {
  return { value };
}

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

/**
 * Phase 21 Task 1b: the evaluator's `'X' is not a known column.` message
 * (`evaluator.ts`'s row-context identifier lookup) is only actually true for
 * a genuine authoring typo — an INPUT column is always present in `rowData`
 * (spread from `rawRow` at the top of the row loop below, even when its
 * value is empty), so this message can only fire for a name that is either
 * (a) not a real column at all, or (b) a `formula` column whose OWN
 * evaluation already threw earlier in this same row, so `rowData` never got
 * its key set. Case (b) is a cascade, not an unknown-column defect, and
 * reporting it as one sends the reader looking for a phantom template bug
 * (Phase 21's own diagnosis, from a real 10-issue commit-error list).
 *
 * Matched ONLY against this exact, stable wording — not a generic scan of
 * the formula's identifiers — so a genuinely unrelated fault elsewhere in
 * the same expression (which throws a different message) is never
 * relabelled. Does not touch `evaluator.ts`: this is a translation the
 * orchestrator applies AFTER the fact, using context the evaluator itself
 * doesn't have (which columns already failed this row).
 */
// Column identifiers are `SECTIONID_COLUMNID` (both `/^[A-Z][A-Z0-9]*$/`,
// joined by `_`) — the character class below must include the underscore or
// every composite column name fails to match.
const UNKNOWN_COLUMN_PATTERN = /^'([A-Z][A-Z0-9_]*)' is not a known column\.$/;

/**
 * Phase 49G: the evaluator's `SUMMARY_FN has no value yet.` (readCell on the
 * `null` a failed pre-row field leaves in the row's summary map). The same
 * cascade as above, for a summary field instead of a formula column: the
 * field's OWN error kind is what the row cell shows.
 */
const EMPTY_SUMMARY_PATTERN = /^(SUMMARY_[A-Z][A-Z0-9]*) has no value yet\.$/;

/**
 * Phase 49K: the evaluator's summary-context `'SUMMARY_X' is not a known
 * summary field.` (evaluator.ts). Only ever true for a typo. For a field the
 * template HAS, it means that field failed earlier in this same pass and so
 * never reached `summaryValues` — the summary version of the column cascade
 * above, resolved by `resolveSummaryError`.
 */
const UNKNOWN_SUMMARY_PATTERN = /^'(SUMMARY_[A-Z][A-Z0-9]*)' is not a known summary field\.$/;

/**
 * Phase 49K correction: the evaluator's aggregate saying a cell of a column is
 * empty (evaluator.ts, evaluateColumnAggregate). For a formula column that
 * FAILED in a filled row, the cell is empty because of that failure — see
 * resolveSummaryError.
 */
const NOT_FILLED_PATTERN = /^([A-Z][A-Z0-9_]*) is not filled in for every row yet\.$/;

type FailureKind = 'awaiting-input' | 'invalid-computation';

/**
 * Phase 49K: a summary field that fails only because it reads another
 * summary field that failed gets that field's KIND (ADR-010: never upgraded
 * or downgraded) and says which dependency has no value, as resolveRowError
 * does for a column. A name the template does not have keeps the evaluator's
 * own message. Exported for recordCalculationTrace.ts, which must say the same.
 *
 * Phase 49K correction: the same for an aggregate over a formula column that
 * failed in the filled rows (`failedColumnKinds`, the worst kind per column).
 * Absent from every filled row, the evaluator calls it "'X' is not a known
 * column." — an authoring error — and a genuine error in SOME rows reaches the
 * aggregate as a quiet "X is not filled in for every row yet.". Either way the
 * summary takes the column's own failure kind and says
 * `<FIELD> has no value because X has no value in every row yet.` An awaiting
 * "not filled in" keeps the evaluator's message: it is already right.
 */
export function resolveSummaryError(
  error: unknown,
  label: string,
  failedSummaries: Map<string, FailureKind>,
  failedColumnKinds: Map<string, FailureKind> = new Map(),
): MockupCellResult {
  const message = error && typeof error === 'object' && 'message' in error ? String((error as { message: unknown }).message) : '';
  const match = UNKNOWN_SUMMARY_PATTERN.exec(message);
  const dependencyKind = match ? failedSummaries.get(match[1]) : undefined;
  if (match && dependencyKind) {
    return {
      value: null,
      error: {
        kind: dependencyKind,
        message: `${label} has no value because its dependency '${match[1]}' does not have a value.`,
      },
    };
  }
  const unknownColumn = UNKNOWN_COLUMN_PATTERN.exec(message);
  const notFilled = NOT_FILLED_PATTERN.exec(message);
  const column = unknownColumn?.[1] ?? notFilled?.[1];
  const columnKind = column ? failedColumnKinds.get(column) : undefined;
  if (column && columnKind && (unknownColumn || columnKind === 'invalid-computation')) {
    return {
      value: null,
      error: { kind: columnKind, message: `${label} has no value because ${column} has no value in every row yet.` },
    };
  }
  return toCellError(error);
}

/**
 * The cascade rule for one row cell (Phase 21 / 49G), on an error's message:
 * a formula column that fails only because it reads a formula column (or a
 * pre-row summary field) that already failed in this row gets that
 * dependency's KIND and names it. `null` when the error is not such a
 * cascade. Exported (Phase 49K correction) so recordCalculationTrace.ts can
 * tell which columns failed, and how, exactly as the cells do.
 */
export function resolveRowFailure(
  message: string,
  column: string,
  sourceByColumn: Map<string, string>,
  failedColumns: Map<string, FailureKind>,
  failedSummaries: Map<string, FailureKind> = new Map(),
): { kind: FailureKind; message: string } | null {
  const summaryMatch = EMPTY_SUMMARY_PATTERN.exec(message);
  const summaryKind = summaryMatch ? failedSummaries.get(summaryMatch[1]) : undefined;
  if (summaryMatch && summaryKind) {
    return {
      kind: summaryKind,
      message: `${column} has no value because its dependency '${summaryMatch[1]}' does not have a value.`,
    };
  }
  const match = UNKNOWN_COLUMN_PATTERN.exec(message);
  if (match) {
    const dependency = match[1];
    const dependencyKind = sourceByColumn.has(dependency) ? failedColumns.get(dependency) : undefined;
    if (dependencyKind) {
      // ADR-010: the failed dependency's own KIND propagates unchanged —
      // awaiting-input stays awaiting-input (quiet), a genuine
      // invalid-computation stays invalid-computation (prominent). Never
      // upgraded or downgraded by passing through this column.
      return {
        kind: dependencyKind,
        message: `${column} has no value because its dependency '${dependency}' does not have a value.`,
      };
    }
  }
  return null;
}

/** Phase 49K correction: merges `kind` in for `column` — a genuine error outranks a wait. */
export function mergeFailureKind(kinds: Map<string, FailureKind>, column: string, kind: FailureKind): void {
  if (kinds.get(column) !== 'invalid-computation') kinds.set(column, kind);
}

function resolveRowError(
  error: unknown,
  column: string,
  sourceByColumn: Map<string, string>,
  failedColumns: Map<string, FailureKind>,
  /** Phase 49G: pre-row summary fields that failed, keyed `SUMMARY_<id>`. Rows only. */
  failedSummaries: Map<string, FailureKind> = new Map(),
): MockupCellResult {
  if (error instanceof Error) {
    const cascade = resolveRowFailure(error.message, column, sourceByColumn, failedColumns, failedSummaries);
    if (cascade) return { value: null, error: cascade };
  }
  return toCellError(error);
}

export function evaluateMockup(
  template: RecorderTemplate,
  rawRows: Array<Record<string, CellValue>>,
  env: Record<string, CellValue>,
  standardsById: StandardsById = {},
  /** ADR-017: the typed cells of each report block's own rows. */
  blockRows: BlockRowsInput = {},
  /** Phase 50D2: DIR_NAME, DIR_UNIT and UUC_UNIT for the text blocks' placeholders. */
  textNames: ReportTextNames = {},
): MockupResult {
  const customFunctions = buildCustomFunctions(template);
  const shape = buildShape(template);
  const standardColumnKey = findStandardColumnKey(template);

  const formulaColumns = template.sections.flatMap((section) =>
    section.columns
      .filter((c) => c.type === 'formula' && c.expression)
      .map((c) => ({ column: `${section.id}_${c.id}`, source: c.expression as string })),
  );
  const { evaluationOrder } = validateColumnFormulas(formulaColumns, shape);
  const sourceByColumn = new Map(formulaColumns.map((f) => [f.column, f.source]));

  // Summary fields, topologically sorted on SUMMARY_* cross-references —
  // the same machinery Phase 3 uses for custom functions and column formulas.
  const summaryEdges = new Map<string, string[]>();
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
      // Syntax errors surface when this field is evaluated below.
    }
    summaryEdges.set(field.id, deps);
  }
  const { order: summaryOrder } = topologicalSort(
    template.summaryFields.map((f) => f.id),
    summaryEdges,
  );

  const summaryValues: Record<string, CellValue> = {};
  const summaryResults: Record<string, MockupCellResult> = {};

  // ── Phase 49G: summary fields the rows read, evaluated BEFORE the rows ──
  //
  // Only fields built from typed data (rowVisibleSummaryIds), so nothing here
  // depends on a formula column and no loop is possible. Evaluated over the
  // rows that hold data, so a blank row the technician has not used yet does
  // not hold them at awaiting-input. Sorted on their own: they read only each
  // other, so this order is complete even if some OTHER fields form a loop.
  const preRowResults = new Map<string, MockupCellResult>();
  // What every row sees: the value, or null for a field that failed.
  const rowSummary: Record<string, CellValue> = {};
  const failedSummaries = new Map<string, 'awaiting-input' | 'invalid-computation'>();
  const preRowIds = preRowSummaryIds(template);
  if (preRowIds.length > 0) {
    const filledRows = rawRows.filter((row) => !isRowEmpty(template, row as RecordRow));
    for (const fieldId of topologicalSort(preRowIds, summaryEdges).order) {
      const field = template.summaryFields.find((f) => f.id === fieldId);
      if (!field) continue;
      const label = `SUMMARY_${fieldId}`;
      try {
        const value = evaluate(parseExpression(field.expression), {
          kind: 'summary',
          rows: filledRows,
          env,
          summary: summaryValues,
          customFunctions,
        });
        summaryValues[label] = value as CellValue;
        rowSummary[label] = value as CellValue;
        preRowResults.set(fieldId, toCellResult(value));
      } catch (error) {
        const result = toCellError(error);
        rowSummary[label] = null;
        failedSummaries.set(label, result.error!.kind);
        preRowResults.set(fieldId, result);
      }
    }
  }

  const rowDataForSummary: Array<Record<string, CellValue>> = [];
  // Phase 49K correction: each formula column that failed in a filled row,
  // with its worst kind — what an aggregate over it must report.
  const failedColumnKinds = new Map<string, FailureKind>();
  const rowResults: Array<Record<string, MockupCellResult>> = rawRows.map((rawRow) => {
    // rowData accumulates computed formula-column values so a later formula
    // column can reference an earlier one, matching the row-context rule.
    const rowData: Record<string, CellValue> = { ...rawRow };
    const results: Record<string, MockupCellResult> = {};

    // ADR-013 D4: STD_* is resolved PER ROW from that row's own standard.
    // A row with no standard selected, or one naming a standard we were not
    // given, gets `null` — every STD_* then raises awaiting-input, and the
    // coefficient zero-default in buildStandardVariables is never reached.
    const selectedStandardId = standardColumnKey ? rawRow[standardColumnKey] : null;
    const selectedStandard =
      typeof selectedStandardId === 'string' && selectedStandardId
        ? standardsById[selectedStandardId]
        : undefined;
    const std = selectedStandard ? buildStandardVariables(selectedStandard) : null;

    for (const key of Object.keys(rawRow)) {
      results[key] = toCellResult(rawRow[key] as FormulaValue);
    }

    // Phase 49L (owner decision L1): a row the technician has not used shows
    // nothing — no value, no error — whether stored as `{}` or with null keys.
    // Its formulas are not evaluated; nothing reads them (summaries, blocks
    // and commit all skip blank rows).
    if (isRowEmpty(template, rawRow as RecordRow)) {
      for (const column of evaluationOrder) {
        if (sourceByColumn.has(column)) results[column] = { value: null };
      }
      rowDataForSummary.push(rowData);
      return results;
    }

    // Phase 21 Task 1b: which formula columns have already failed THIS row,
    // and with which error kind — see resolveRowError's own comment.
    const failedColumns = new Map<string, 'awaiting-input' | 'invalid-computation'>();

    for (const column of evaluationOrder) {
      const source = sourceByColumn.get(column);
      if (!source) continue;
      try {
        const value = evaluate(parseExpression(source), {
          kind: 'row',
          row: rowData,
          env,
          std,
          summary: rowSummary,
          customFunctions,
        });
        rowData[column] = value as CellValue;
        results[column] = toCellResult(value);
      } catch (error) {
        const resolved = resolveRowError(error, column, sourceByColumn, failedColumns, failedSummaries);
        results[column] = resolved;
        failedColumns.set(column, resolved.error!.kind);
      }
    }

    for (const [column, kind] of failedColumns) mergeFailureKind(failedColumnKinds, column, kind);
    rowDataForSummary.push(rowData);
    return results;
  });

  // Phase 49K: summaries and report blocks read only the rows that hold data
  // (`isRowEmpty`, the same rule commit and the pre-row fields use), so a
  // blank row left in a draft never holds a summary at awaiting-input. Every
  // row still has its own entry in `rowResults` above.
  const filledRowData = rowDataForSummary.filter((_, i) => !isRowEmpty(template, rawRows[i] as RecordRow));

  for (const fieldId of summaryOrder) {
    // Phase 49G: a pre-row field keeps the result the rows saw — evaluated
    // once, never again over a different set of rows.
    const preRow = preRowResults.get(fieldId);
    if (preRow) {
      summaryResults[fieldId] = preRow;
      continue;
    }
    const field = template.summaryFields.find((f) => f.id === fieldId);
    if (!field) continue;
    try {
      const value = evaluate(parseExpression(field.expression), {
        kind: 'summary',
        rows: filledRowData,
        env,
        summary: summaryValues,
        customFunctions,
      });
      summaryValues[`SUMMARY_${fieldId}`] = value as CellValue;
      summaryResults[fieldId] = toCellResult(value);
    } catch (error) {
      const label = `SUMMARY_${fieldId}`;
      const resolved = resolveSummaryError(error, label, failedSummaries, failedColumnKinds);
      summaryResults[fieldId] = resolved;
      failedSummaries.set(label, resolved.error!.kind);
    }
  }
  // A loop among OTHER summary fields cuts `summaryOrder` short; a pre-row
  // field the rows already read is still reported.
  for (const [fieldId, preRow] of preRowResults) {
    if (!(fieldId in summaryResults)) summaryResults[fieldId] = preRow;
  }

  // ── Report blocks (ADR-017 D4) ─────────────────────────────────────────
  //
  // Deliberately LAST: blocks may read col_* aggregates over the measurement
  // rows and SUMMARY_* values, so both must already be final. This ordering
  // is the whole reason D4 specifies "blocks evaluate after all measurement
  // rows and after summary fields" — evaluating them earlier would read a
  // half-built `summaryValues` and produce plausible wrong numbers rather
  // than an error.
  const blockResults: Record<string, Array<Record<string, MockupCellResult>>> = {};
  for (const block of template.reportBlocks ?? []) {
    if (block.kind !== 'table') continue;

    const blockColumnKeys = block.columns.map((c) => `${block.id}_${c.id}`);
    const blockShape: TemplateShape = { ...shape, blockColumns: blockColumnKeys };

    const blockFormulaColumns = block.columns
      .filter((c) => c.type === 'formula' && c.expression)
      .map((c) => ({ column: `${block.id}_${c.id}`, source: c.expression as string }));
    // Same topological machinery as measurement columns — a block formula may
    // reference another formula column of its OWN block, and a cycle between
    // them is rejected exactly as it is for sections.
    const { evaluationOrder: blockOrder } = validateColumnFormulas(blockFormulaColumns, blockShape);
    const blockSourceByColumn = new Map(blockFormulaColumns.map((f) => [f.column, f.source]));

    blockResults[block.id] = (blockRows[block.id] ?? []).map((rawBlockRow) => {
      const blockData: Record<string, CellValue> = { ...rawBlockRow };
      const results: Record<string, MockupCellResult> = {};
      for (const key of Object.keys(rawBlockRow)) {
        results[key] = toCellResult(rawBlockRow[key] as FormulaValue);
      }

      const failedColumns = new Map<string, 'awaiting-input' | 'invalid-computation'>();
      for (const column of blockOrder) {
        const source = blockSourceByColumn.get(column);
        if (!source) continue;
        try {
          const value = evaluate(parseExpression(source), {
            kind: 'block',
            block: blockData,
            rows: filledRowData,
            env,
            summary: summaryValues,
            customFunctions,
          });
          blockData[column] = value as CellValue;
          results[column] = toCellResult(value);
        } catch (error) {
          const resolved = resolveRowError(error, column, blockSourceByColumn, failedColumns);
          results[column] = resolved;
          failedColumns.set(column, resolved.error!.kind);
        }
      }
      return results;
    });
  }

  // ── Report text blocks (Phase 50D2, ADR-017 D6/D7) ─────────────────────
  //
  // After the table blocks, for the reason they come last: a placeholder
  // reads SUMMARY_* and col_* aggregates, which must already be final. Each
  // `{…}` is evaluated on its own in block context marked as a text
  // placeholder, so FIXED, NUMTEXT, DECIMALS and the three caller-supplied
  // names resolve there and nowhere else. One that throws becomes its
  // `[unresolved: …]` marker and the rest of the sentence is untouched
  // (interpolateBlockText). Table blocks are not affected.
  const textBlocks = (template.reportBlocks ?? []).filter((block) => block.kind === 'text');
  const textResults: Record<string, InterpolationResult> = {};
  for (const block of textBlocks) {
    textResults[block.id] = interpolateBlockText(block.text ?? '', (expression) =>
      evaluate(parseExpression(expression), {
        kind: 'block',
        block: {},
        rows: filledRowData,
        env,
        summary: summaryValues,
        customFunctions,
        textPlaceholder: textNames,
      }),
    );
  }

  // ── Record-page warnings (Phase 62) ────────────────────────────────────
  //
  // A summary field's warning shows when the field's value is exactly the
  // number 1. Filled like a text block, but with no caller-supplied names
  // (`textPlaceholder: {}`), so DIR_NAME, DIR_UNIT, UUC_UNIT and REMARK
  // become markers; the record page puts the direction label in front.
  const warned = template.summaryFields.filter((field) => field.warning?.trim());
  const warnings: Record<string, InterpolationResult> = {};
  for (const field of warned) {
    const result = summaryResults[field.id];
    if (!result || result.error || result.value !== 1) continue;
    warnings[field.id] = interpolateBlockText(field.warning as string, (expression) =>
      evaluate(parseExpression(expression), {
        kind: 'block',
        block: {},
        rows: filledRowData,
        env,
        summary: summaryValues,
        customFunctions,
        textPlaceholder: {},
      }),
    );
  }

  return {
    rows: rowResults,
    summary: summaryResults,
    blocks: blockResults,
    ...(textBlocks.length > 0 ? { texts: textResults } : {}),
    ...(warned.length > 0 ? { warnings } : {}),
  };
}
