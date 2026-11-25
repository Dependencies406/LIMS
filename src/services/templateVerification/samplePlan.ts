/**
 * Phase 80G2 — the hand-calculation sample plan (V5 step 2, V7, V8, V19, V27,
 * V31, V32, V33).
 *
 * From the 80G mock-up sets (`CoverageReport`), the list of cells the user
 * hand calculates, in the app's calculation order, with what the user is shown
 * at each step (the app's values of everything the cell reads, V32) and the
 * app's answer.
 *
 * TASK 1, THE CANDIDATES (`candidateSteps`). For every set and every direction
 * evaluationArgs gives, evaluateMockup runs once; every formula-column cell of
 * every row and every summary field that produced a value (no error, V27) is a
 * candidate. Each candidate is then evaluated ALONE with `evaluateWithProbe`
 * on its own parsed expression, in the context the app builds for it
 * (recorderTemplateMockup.ts :405-411 pre-row summaries, :469-476 row cells,
 * :508-514 other summaries), filled from that evaluateMockup result:
 *   - a pre-row summary: the filled raw rows, env, the pre-row summaries before
 *     it (in the app's pre-row order) that produced a value;
 *   - a row cell: the raw row plus the values of the row's formula columns
 *     before it in the app's evaluation order that produced a value, env, the
 *     row's standard (buildStandardVariables), the pre-row summary values (null
 *     for one that failed, as the app does);
 *   - another summary: the filled rows (raw row plus every formula value that
 *     produced one), env, every summary before it in the app's summary order
 *     that produced a value;
 * and the bindings of buildCustomFunctions (80G's copy of the app's).
 * What a candidate covers comes from the probe's own events:
 *   - outcomes: `branch-skipped` events, mapped to keys exactly as 80F / 80G
 *     number them (walk() pre-order per item; whenFalse skipped = 'true');
 *   - functions it calls: `call-entered` events (a function without ternaries
 *     appears in no hit, and the inventory's static reads list calls on untaken
 *     branches, so neither of those can say which functions ran).
 * THE GATE (rule c): the value must equal evaluateMockup's (=== or both NaN)
 * and the outcomes must equal the 80G probed evaluation's hits for the same
 * cell (same set, direction, cellKey, rowIndex); either differing throws.
 *
 * TASK 2, THE SELECTION (`buildSamplePlan`). Universe = every 80F inventory
 * item key + every branch outcome key. A step covers its own item, every
 * function it called (V31) and every outcome it took. Greedy cover: while a
 * key is uncovered, take the candidate covering the most uncovered keys; ties
 * go to the candidate first in plan order (below). Then redundant steps are
 * removed: passes over the chosen steps in reverse pick order, removing a step
 * whose every key is also covered by another chosen step, until a pass removes
 * nothing. Then 2-for-1 swaps: the first pair of chosen steps (plan order)
 * that one candidate can replace is replaced by the first such candidate, the
 * removal runs again, and this repeats until no pair can be replaced.
 * PLAN ORDER: set (report order) -> direction (template order) ->
 * pre-row summaries (80F order) -> rows ascending, each row's cells in 80F
 * order -> other summaries (80F order).
 *
 * Deterministic: no randomness, no dates; every list is walked in a fixed
 * order. Pure: no Firestore, no React, no file or network access.
 */

import type { RecordRow, RecorderTemplate } from '../../types';
import {
  evaluateWithProbe,
  parseExpression,
  topologicalSort,
  validateColumnFormulas,
  walk,
  type CellValue,
  type CustomFunctionBinding,
  type EvaluationContext,
  type EvaluationEvent,
  type ExpressionNode,
  type FormulaValue,
  type TemplateShape,
} from '../../modules/recorder/formula';
import { evaluateMockup, findStandardColumnKey, isRowEmpty, type MockupResult } from '../recorderTemplateMockup';
import { preRowSummaryIds, rowVisibleSummaryIds } from '../recorderTemplateValidation';
import { buildStandardVariables } from '../referenceStandardVariables';
import { buildCalculationInventory, type CalculationInventory } from './calculationInventory';
import type { CoverageReport } from './mockupGenerator';
import { evaluationArgs, type DirectionEvaluationArgs, type MockInputSet } from './mockupInputSet';
import { allBranchKeys, branchKey, buildCustomFunctions, compareWithMockup, prepareProbedEvaluation, type BranchOutcome } from './probedEvaluation';

// ── Public shapes ────────────────────────────────────────────────────────────

export interface StepRead {
  /** As the formula reads it, e.g. 'M_Q1', 'SUMMARY_FN', 'ENV_TEMP_R3', 'STD_C1'. */
  name: string;
  /** The column / summary label when the name is one, else null. */
  label: string | null;
  /** The probe's ResolveSource. */
  source: string;
  /** The app's value the user is shown (V32). */
  value: FormulaValue;
}

export interface StepAggregate {
  functionName: string;
  column: string;
  values: number[];
  value: number;
}

export interface CandidateStep {
  setId: string;
  directionId: string;
  /** 0-based row of the set; null for a summary field. */
  rowIndex: number | null;
  /** 'M_SQ' or 'SUMMARY_FN', as the 80F inventory. */
  itemKey: string;
  /** From call-entered, sorted, without duplicates. */
  functionsCalled: string[];
  /** Branch keys taken, sorted, without duplicates. */
  outcomes: string[];
  /** First resolution of each non-local name, in resolution order. */
  reads: StepRead[];
  aggregates: StepAggregate[];
  /** evaluateMockup's value of this cell. */
  appValue: FormulaValue;
}

export interface SampleStep extends CandidateStep {
  /** 1-based, in plan order. */
  stepNo: number;
  /** From the 80F inventory item. */
  label: string;
  readable: string;
  /** Items and outcome keys this step covers: itself, functionsCalled, outcomes. */
  covers: string[];
}

export interface SamplePlan {
  templateId: string;
  templateVersion: number | null;
  seed: number;
  /** Only the sets with at least one step (V33), in report order. */
  sets: MockInputSet[];
  droppedSetIds: string[];
  steps: SampleStep[];
  totals: { items: number; outcomes: number; steps: number };
}

/** Numbers of the selection, for the RESULT. */
export interface SelectionStats {
  candidates: number;
  universe: number;
  greedySteps: number;
  /** Steps removed as redundant (after the greedy and after each swap). */
  removedAsRedundant: number;
  /** 2-for-1 swaps made. */
  swaps: number;
  steps: number;
}

// ── Template-level preparation (independent of the inputs) ───────────────────

/** recorderTemplateMockup.ts:151-163 buildShape (private there), copied unchanged. */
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

interface Outcome {
  itemKey: string;
  ternaryIndex: number;
  outcome: BranchOutcome;
}

interface Prepared {
  template: RecorderTemplate;
  inventory: CalculationInventory;
  customFunctions: Record<string, CustomFunctionBinding>;
  standardColumnKey: string | null;
  evaluationOrder: string[];
  /** Formula column -> its tree, parsed once here (undefined: did not parse). */
  columnAst: Map<string, ExpressionNode | undefined>;
  /** Summary id -> its tree (the FIRST field with the id, as the app's `find`). */
  summaryAst: Map<string, ExpressionNode | undefined>;
  preRowOrder: string[];
  summaryOrder: string[];
  /** Skipped node -> the outcome that skipping it means. */
  skipped: Map<ExpressionNode, Outcome>;
  /** Item key -> 80F inventory order. */
  itemOrder: Map<string, number>;
  labels: Map<string, string>;
}

function tryParse(source: string): ExpressionNode | undefined {
  try {
    return parseExpression(source);
  } catch {
    return undefined;
  }
}

/**
 * Numbers one item's ternaries as the 80F inventory does (walk() pre-order)
 * and records which skipped node means which outcome. Returns the condition
 * positions, compared with the inventory's.
 */
function mapTernaries(ast: ExpressionNode, itemKey: string, skipped: Map<ExpressionNode, Outcome>): string[] {
  const found: string[] = [];
  walk(ast, (node) => {
    if (node.type !== 'Ternary') return;
    const ternaryIndex = found.length;
    found.push(`${itemKey}#${ternaryIndex}@${node.condition.position.line}:${node.condition.position.column}`);
    skipped.set(node.whenFalse, { itemKey, ternaryIndex, outcome: 'true' });
    skipped.set(node.whenTrue, { itemKey, ternaryIndex, outcome: 'false' });
  });
  return found;
}

function prepare(template: RecorderTemplate): Prepared {
  const inventory = buildCalculationInventory(template);
  const customFunctions = buildCustomFunctions(template);
  const shape = buildShape(template);

  // recorderTemplateMockup.ts:353-359
  const formulaColumns = template.sections.flatMap((section) =>
    section.columns
      .filter((c) => c.type === 'formula' && c.expression)
      .map((c) => ({ column: `${section.id}_${c.id}`, source: c.expression as string })),
  );
  const { evaluationOrder } = validateColumnFormulas(formulaColumns, shape);
  const columnAst = new Map(formulaColumns.map((f) => [f.column, tryParse(f.source)]));

  const summaryAst = new Map<string, ExpressionNode | undefined>();
  for (const field of template.summaryFields) {
    if (!summaryAst.has(field.id)) summaryAst.set(field.id, tryParse(field.expression));
  }

  // :363-381, :397-400 the app's summary orders.
  const summaryEdges = new Map<string, string[]>();
  for (const field of template.summaryFields) {
    const deps: string[] = [];
    const ast = tryParse(field.expression);
    if (ast) {
      walk(ast, (node) => {
        if (node.type === 'Identifier' && node.name.startsWith('SUMMARY_')) {
          const depId = node.name.slice('SUMMARY_'.length);
          if (template.summaryFields.some((f) => f.id === depId)) deps.push(depId);
        }
      });
    }
    summaryEdges.set(field.id, deps);
  }
  const summaryOrder = topologicalSort(
    template.summaryFields.map((f) => f.id),
    summaryEdges,
  ).order;
  const preRowIds = preRowSummaryIds(template);
  const preRowOrder = preRowIds.length > 0 ? topologicalSort(preRowIds, summaryEdges).order : [];

  // The branch map. Function bodies: the bindings' own trees (the evaluator
  // reports nodes of the body it runs, which is binding.body =
  // parseFunctionDefinition(customFunctionToSource(fn)).body).
  const skipped = new Map<ExpressionNode, Outcome>();
  const positions: string[] = [];
  for (const [name, binding] of Object.entries(customFunctions)) positions.push(...mapTernaries(binding.body, name, skipped));
  for (const [column, ast] of columnAst) if (ast) positions.push(...mapTernaries(ast, column, skipped));
  for (const [id, ast] of summaryAst) if (ast) positions.push(...mapTernaries(ast, `SUMMARY_${id}`, skipped));
  const expected = inventory.items.flatMap((item) => item.ternaries.map((t) => `${item.key}#${t.index}@${t.line}:${t.column}`));
  const a = [...positions].sort().join('\n');
  const b = [...expected].sort().join('\n');
  if (a !== b) {
    throw new Error(`Sample plan of ${template.id}: the ternaries of this parse differ from the 80F inventory.`);
  }

  const labels = new Map<string, string>();
  for (const section of template.sections) {
    for (const column of section.columns) labels.set(`${section.id}_${column.id}`, column.label);
  }
  for (const field of template.summaryFields) {
    const key = `SUMMARY_${field.id}`;
    if (!labels.has(key)) labels.set(key, field.label);
  }

  return {
    template,
    inventory,
    customFunctions,
    standardColumnKey: findStandardColumnKey(template),
    evaluationOrder,
    columnAst,
    summaryAst,
    preRowOrder,
    summaryOrder,
    skipped,
    itemOrder: new Map(inventory.items.map((item) => [item.key, item.order])),
    labels,
  };
}

// ── One cell, alone ──────────────────────────────────────────────────────────

interface Evaluated {
  value: FormulaValue;
  functionsCalled: string[];
  outcomes: string[];
  reads: StepRead[];
  aggregates: StepAggregate[];
}

function sortedUnique(values: Iterable<string>): string[] {
  return [...new Set(values)].sort();
}

function evaluateAlone(prepared: Prepared, ast: ExpressionNode, context: EvaluationContext): Evaluated {
  const calls: string[] = [];
  const outcomes: string[] = [];
  const reads: StepRead[] = [];
  const readNames = new Set<string>();
  const aggregates: StepAggregate[] = [];
  const probe = {
    onEvent(event: EvaluationEvent): void {
      switch (event.type) {
        case 'call-entered':
          calls.push(event.functionName);
          break;
        case 'branch-skipped': {
          const outcome = prepared.skipped.get(event.node);
          if (outcome) outcomes.push(branchKey(outcome.itemKey, outcome.ternaryIndex, outcome.outcome));
          break; // otherwise the right side of and / or (V19)
        }
        case 'resolve':
          if (event.source !== 'local' && !readNames.has(event.name)) {
            readNames.add(event.name);
            reads.push({ name: event.name, label: prepared.labels.get(event.name) ?? null, source: event.source, value: event.value });
          }
          break;
        case 'aggregate':
          aggregates.push({ functionName: event.functionName, column: event.column, values: [...event.values], value: event.value });
          break;
        default:
          break;
      }
    },
  };
  const value = evaluateWithProbe(ast, context, probe);
  return { value, functionsCalled: sortedUnique(calls), outcomes: sortedUnique(outcomes), reads, aggregates };
}

function sameValue(a: FormulaValue, b: FormulaValue): boolean {
  return a === b || (typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b));
}

function same(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

// ── Task 1 ───────────────────────────────────────────────────────────────────

/** The plan-order position of a candidate within its direction. */
interface Placed {
  candidate: CandidateStep;
  /** 0 pre-row summary, 1 row cell, 2 other summary. */
  group: number;
  /** Row index in the evaluated rows (args.rows); -1 for a summary. */
  row: number;
  itemOrder: number;
}

function candidatesOfDirection(
  prepared: Prepared,
  probeHits: Map<string, string[]>,
  setId: string,
  setRows: RecordRow[],
  args: DirectionEvaluationArgs,
  mock: MockupResult,
): Placed[] {
  const { template, customFunctions } = prepared;
  const { rows: rawRows, env, standards } = args;
  const placed: Placed[] = [];
  const directionId = args.directionId;

  const add = (itemKey: string, rowIndex: number | null, group: number, ast: ExpressionNode, context: EvaluationContext, appValue: FormulaValue): FormulaValue => {
    const cell = evaluateAlone(prepared, ast, context);
    const where = `${template.id} ${setId} ${directionId} ${rowIndex === null ? 'summary' : `row ${rowIndex}`} ${itemKey}`;
    if (!sameValue(cell.value, appValue)) {
      throw new Error(`Sample plan gate (rule c): ${where} re-evaluated alone gives ${String(cell.value)}, evaluateMockup ${String(appValue)}.`);
    }
    const expected = probeHits.get(`${itemKey}|${rowIndex === null ? '' : rowIndex}`) ?? [];
    if (!same(cell.outcomes, expected)) {
      throw new Error(
        `Sample plan gate (rule c): ${where} takes [${cell.outcomes.join(', ')}] alone, the 80G probe recorded [${expected.join(', ')}].`,
      );
    }
    // The set's own row number (evaluationArgs keeps only rows that hold data).
    const setRow = rowIndex === null ? null : setRows.indexOf(rawRows[rowIndex] as RecordRow);
    if (rowIndex !== null && setRow! < 0) throw new Error(`Sample plan: ${where} row not found in the set.`);
    placed.push({
      candidate: {
        setId,
        directionId,
        rowIndex: setRow,
        itemKey,
        functionsCalled: cell.functionsCalled,
        outcomes: cell.outcomes,
        reads: cell.reads,
        aggregates: cell.aggregates,
        appValue,
      },
      group,
      row: rowIndex ?? -1,
      itemOrder: prepared.itemOrder.get(itemKey) ?? Number.MAX_SAFE_INTEGER,
    });
    return cell.value;
  };

  const preRowSet = new Set(prepared.preRowOrder);

  // :393-422 pre-row summaries, over the filled raw rows.
  const filledRows = rawRows.filter((row) => !isRowEmpty(template, row as RecordRow));
  const summaryValues: Record<string, CellValue> = {};
  const rowSummary: Record<string, CellValue> = {};
  for (const fieldId of prepared.preRowOrder) {
    if (!prepared.summaryAst.has(fieldId)) continue;
    const label = `SUMMARY_${fieldId}`;
    const result = mock.summary[fieldId];
    if (!result || result.error) {
      rowSummary[label] = null;
      continue;
    }
    const ast = prepared.summaryAst.get(fieldId)!;
    add(label, null, 0, ast, { kind: 'summary', rows: filledRows, env, summary: { ...summaryValues }, customFunctions }, result.value as FormulaValue);
    summaryValues[label] = result.value as CellValue;
    rowSummary[label] = result.value as CellValue;
  }

  // :424-489 rows.
  const rowDataForSummary: Array<Record<string, CellValue>> = [];
  rawRows.forEach((rawRow, rowIndex) => {
    const rowData: Record<string, CellValue> = { ...rawRow };
    if (isRowEmpty(template, rawRow as RecordRow)) {
      rowDataForSummary.push(rowData);
      return;
    }
    const selectedStandardId = prepared.standardColumnKey ? rawRow[prepared.standardColumnKey] : null;
    const selectedStandard =
      typeof selectedStandardId === 'string' && selectedStandardId ? standards[selectedStandardId] : undefined;
    const std = selectedStandard ? buildStandardVariables(selectedStandard) : null;
    for (const column of prepared.evaluationOrder) {
      if (!prepared.columnAst.has(column)) continue;
      const result = mock.rows[rowIndex]?.[column];
      if (!result || result.error) continue;
      const ast = prepared.columnAst.get(column)!;
      add(
        column,
        rowIndex,
        1,
        ast,
        { kind: 'row', row: { ...rowData }, env, std, summary: { ...rowSummary }, customFunctions },
        result.value as FormulaValue,
      );
      rowData[column] = result.value as CellValue;
    }
    rowDataForSummary.push(rowData);
  });

  // :495-523 the other summaries, over the filled rows' data.
  const filledRowData = rowDataForSummary.filter((_, i) => !isRowEmpty(template, rawRows[i] as RecordRow));
  for (const fieldId of prepared.summaryOrder) {
    if (preRowSet.has(fieldId) || !prepared.summaryAst.has(fieldId)) continue;
    const result = mock.summary[fieldId];
    if (!result || result.error) continue;
    const label = `SUMMARY_${fieldId}`;
    add(
      label,
      null,
      2,
      prepared.summaryAst.get(fieldId)!,
      { kind: 'summary', rows: filledRowData, env, summary: { ...summaryValues }, customFunctions },
      result.value as FormulaValue,
    );
    summaryValues[label] = result.value as CellValue;
  }

  return placed.sort((x, y) => x.group - y.group || x.row - y.row || x.itemOrder - y.itemOrder);
}

/** Every candidate in plan order (set, direction, pre-row summaries, rows, other summaries). */
function placedCandidates(prepared: Prepared, report: CoverageReport): CandidateStep[] {
  const { template } = prepared;
  if (report.templateId !== template.id) {
    throw new Error(`Sample plan: the report is of template ${report.templateId}, not ${template.id}.`);
  }
  const probe = prepareProbedEvaluation(template);
  const candidates: CandidateStep[] = [];
  for (const { set } of report.sets) {
    for (const args of evaluationArgs(template, set)) {
      const mock = evaluateMockup(template, args.rows, args.env, args.standards, {}, args.textNames);
      const probed = probe.evaluate(args);
      const differences = compareWithMockup(probed.result, mock);
      if (differences.length > 0) {
        throw new Error(`Sample plan: ${template.id} ${set.setId} ${args.directionId}: 80G probe differs from evaluateMockup: ${differences.join('; ')}`);
      }
      const hitsByCell = new Map<string, Set<string>>();
      for (const hit of probed.hits) {
        const key = `${hit.cellKey}|${hit.rowIndex === null ? '' : hit.rowIndex}`;
        if (!hitsByCell.has(key)) hitsByCell.set(key, new Set());
        hitsByCell.get(key)!.add(hit.key);
      }
      const probeHits = new Map([...hitsByCell].map(([key, keys]) => [key, [...keys].sort()]));
      const setRows = set.directions[args.directionId]?.rows ?? [];
      for (const placed of candidatesOfDirection(prepared, probeHits, set.setId, setRows, args, mock)) {
        candidates.push(placed.candidate);
      }
    }
  }
  return candidates;
}

/**
 * Every cell of every set and direction that produced a value, each
 * re-evaluated alone (rule b) and checked against evaluateMockup and the 80G
 * hits (rule c, throws on a difference). In plan order.
 */
export function candidateSteps(template: RecorderTemplate, report: CoverageReport): CandidateStep[] {
  return placedCandidates(prepare(template), report);
}

// ── Task 2 ───────────────────────────────────────────────────────────────────

/** itself + functionsCalled + outcomes, without duplicates. */
export function coversOf(candidate: CandidateStep): string[] {
  return [...new Set([candidate.itemKey, ...candidate.functionsCalled, ...candidate.outcomes])];
}

/** Every inventory item key + every branch outcome key, sorted. */
export function sampleUniverse(template: RecorderTemplate): string[] {
  return sortedUnique([...buildCalculationInventory(template).items.map((item) => item.key), ...allBranchKeys(template)]);
}

/**
 * Greedy cover, then removal of redundant steps. Returns the chosen
 * candidates' indexes, ascending (= plan order).
 */
function selectCover(
  covers: string[][],
  universe: string[],
): { chosen: number[]; greedySteps: number; removedAsRedundant: number; swaps: number } {
  const inUniverse = new Set(universe);
  covers.forEach((keys, i) => {
    const outside = keys.filter((key) => !inUniverse.has(key));
    if (outside.length > 0) throw new Error(`Sample plan: candidate ${i} covers keys outside the universe: ${outside.join(', ')}.`);
  });

  const uncovered = new Set(universe);
  const picked: number[] = [];
  while (uncovered.size > 0) {
    let best = -1;
    let bestGain = 0;
    for (let i = 0; i < covers.length; i++) {
      let gain = 0;
      for (const key of covers[i]) if (uncovered.has(key)) gain++;
      if (gain > bestGain) {
        best = i;
        bestGain = gain;
      }
    }
    if (best < 0) {
      throw new Error(`Sample plan: full coverage cannot be reached from the sets; not covered: ${[...uncovered].sort().join(', ')}.`);
    }
    picked.push(best);
    for (const key of covers[best]) uncovered.delete(key);
  }
  const greedySteps = picked.length;

  const count = new Map<string, number>();
  const take = (i: number, delta: number): void => {
    for (const key of covers[i]) count.set(key, (count.get(key) ?? 0) + delta);
  };
  for (const i of picked) take(i, 1);
  let kept = [...picked];
  let removedAsRedundant = 0;

  // Remove redundant steps: passes in reverse of `kept`, until one removes nothing.
  const prune = (): void => {
    for (;;) {
      let removed = false;
      for (const i of [...kept].reverse()) {
        if (covers[i].every((key) => (count.get(key) ?? 0) >= 2)) {
          take(i, -1);
          kept = kept.filter((j) => j !== i);
          removed = true;
          removedAsRedundant++;
        }
      }
      if (!removed) break;
    }
  };
  prune();

  // 2-for-1 swaps: the first pair (x, y) of kept steps, in plan order, whose
  // keys not covered by the other steps are all covered by ONE candidate (the
  // first in plan order) is replaced by it; then prune again; repeat until no
  // pair can be replaced. Each swap removes a step, so this ends.
  let swaps = 0;
  for (;;) {
    kept.sort((x, y) => x - y);
    let done = false;
    for (let a = 0; a < kept.length && !done; a++) {
      for (let b = a + 1; b < kept.length && !done; b++) {
        const x = kept[a];
        const y = kept[b];
        take(x, -1);
        take(y, -1);
        const missing = [...new Set([...covers[x], ...covers[y]])].filter((key) => (count.get(key) ?? 0) === 0);
        let replacement = -1;
        for (let z = 0; z < covers.length && replacement < 0; z++) {
          if (z === x || z === y) continue;
          const keys = new Set(covers[z]);
          if (missing.every((key) => keys.has(key))) replacement = z;
        }
        if (replacement >= 0) {
          kept = kept.filter((j) => j !== x && j !== y);
          if (!kept.includes(replacement)) {
            kept.push(replacement);
            take(replacement, 1);
          }
          swaps++;
          done = true;
        } else {
          take(x, 1);
          take(y, 1);
        }
      }
    }
    if (!done) break;
    prune();
  }
  return { chosen: kept.sort((x, y) => x - y), greedySteps, removedAsRedundant, swaps };
}

/** buildSamplePlan, with the numbers of the selection for the RESULT. */
export function runSamplePlan(template: RecorderTemplate, report: CoverageReport): { plan: SamplePlan; stats: SelectionStats } {
  const prepared = prepare(template);
  const candidates = placedCandidates(prepared, report);
  const universe = sortedUnique([...prepared.inventory.items.map((item) => item.key), ...allBranchKeys(template)]);
  const covers = candidates.map(coversOf);
  const { chosen, greedySteps, removedAsRedundant, swaps } = selectCover(covers, universe);

  const items = new Map(prepared.inventory.items.map((item) => [item.key, item]));
  const steps: SampleStep[] = chosen.map((index, n) => {
    const candidate = candidates[index];
    const item = items.get(candidate.itemKey);
    if (!item) throw new Error(`Sample plan: ${candidate.itemKey} is not an 80F inventory item.`);
    return { stepNo: n + 1, ...candidate, label: item.label, readable: item.readable, covers: covers[index] };
  });

  const used = new Set(steps.map((step) => step.setId));
  const plan: SamplePlan = {
    templateId: report.templateId,
    templateVersion: report.templateVersion,
    seed: report.seed,
    sets: report.sets.filter(({ set }) => used.has(set.setId)).map(({ set }) => set),
    droppedSetIds: report.sets.filter(({ set }) => !used.has(set.setId)).map(({ set }) => set.setId),
    steps,
    totals: { items: prepared.inventory.items.length, outcomes: allBranchKeys(template).length, steps: steps.length },
  };
  return {
    plan,
    stats: { candidates: candidates.length, universe: universe.length, greedySteps, removedAsRedundant, swaps, steps: steps.length },
  };
}

/** The hand-calculation sample: few steps covering every item and branch outcome, in calculation order. */
export function buildSamplePlan(template: RecorderTemplate, report: CoverageReport): SamplePlan {
  return runSamplePlan(template, report).plan;
}
