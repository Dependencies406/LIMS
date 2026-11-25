/**
 * handEntryModel.ts
 *
 * Phase 80I2 Task 1 - the pure model of blind, step-by-step hand entry on the
 * Template Verification screen (owner rulings V7, V11, V52, V73, V74).
 *
 *   - `shownValue`: every value the screen shows for the hand calculation, at
 *     12 significant digits (V73, rule 1a). Nothing else on the screen rounds a
 *     value. The comparison itself always uses the stored full-precision app
 *     value (compareHandValue, unchanged).
 *   - `laterStepReads`: the pairs of steps where an earlier step's card could
 *     show the value of a LATER step's cell. Empty = the step order keeps every
 *     step blind.
 *   - `nextStepNo`: the first step with no hand value (V7: in step order).
 *   - `stepCard`: what the user calculates step k from: the formula, the
 *     functions it calls, the values it reads and the values of the column
 *     aggregates it uses (80I2B, V76: never an aggregate's result). Only for a
 *     step whose earlier steps all have a hand value. Never the
 *     step's own app value, outcomes or covers, and no value of another step
 *     except through this step's reads and aggregates.
 *   - `stepResults` / `resultTotals`: the app value and the comparison, ONLY of
 *     steps that have a hand value (V52: the app value is revealed after the
 *     hand value is submitted).
 *
 * Pure: no Firebase, no React, no clock, no Math.random.
 */

import type { RecorderTemplate } from '../../types';
import type { HandEntry } from '../../types/templateVerification';
import type { CalculationInventory } from './calculationInventory';
import type { SamplePlan, SampleStep } from './samplePlan';
import { compareHandValue, latestEntries, type HandComparison } from './verificationRecord';
import { isNumericStep } from './verificationEvidence';
import { planStepRows } from './verificationScreenModel';

/** V73: the significant digits of every value shown for the hand calculation. */
export const SIGNIFICANT_DIGITS_SHOWN = 12;

/**
 * A value as the hand-calculation screen shows it (V73, rule 1a): a finite
 * number at 12 significant digits (`String(Number(value.toPrecision(12)))`,
 * -0 shown as "0"); any other number as String(); a text in double quotes;
 * true / false; null or undefined as "(no value)".
 */
export function shownValue(value: number | string | boolean | null | undefined): string {
  if (value === null || value === undefined) return '(no value)';
  if (typeof value === 'string') return `"${value}"`;
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (!Number.isFinite(value)) return String(value);
  const rounded = Number(value.toPrecision(SIGNIFICANT_DIGITS_SHOWN));
  if (rounded === 0) return '0';
  return String(rounded);
}

/** Steps in stepNo order (the plan stores them so; sorted here so nothing depends on it). */
function stepsInOrder(plan: SamplePlan): SampleStep[] {
  return [...plan.steps].sort((a, b) => a.stepNo - b.stepNo);
}

export interface LaterStepRead {
  stepNo: number;
  laterStepNo: number;
  /** The name step `stepNo` reads or aggregates: step `laterStepNo`'s item key. */
  name: string;
}

/**
 * Every pair of steps k < j of the same set and direction where step k could
 * show the value of step j's cell: k reads j's item key (same row, or either is
 * a summary), or k aggregates j's column (j a row cell). Empty = blind.
 */
export function laterStepReads(plan: SamplePlan): LaterStepRead[] {
  const steps = stepsInOrder(plan);
  const found: LaterStepRead[] = [];
  for (let a = 0; a < steps.length; a++) {
    const k = steps[a];
    for (let b = a + 1; b < steps.length; b++) {
      const j = steps[b];
      if (j.stepNo <= k.stepNo || j.setId !== k.setId || j.directionId !== k.directionId) continue;
      const reads =
        k.reads.some((read) => read.name === j.itemKey) &&
        (j.rowIndex === k.rowIndex || j.rowIndex === null || k.rowIndex === null);
      const aggregates = j.rowIndex !== null && k.aggregates.some((aggregate) => aggregate.column === j.itemKey);
      if (reads || aggregates) found.push({ stepNo: k.stepNo, laterStepNo: j.stepNo, name: j.itemKey });
    }
  }
  return found;
}

/** The lowest stepNo of the plan with no entry; null when every step has one. */
export function nextStepNo(plan: SamplePlan, entries: readonly HandEntry[]): number | null {
  const entered = new Set(entries.map((entry) => entry.stepNo));
  const next = stepsInOrder(plan).find((step) => !entered.has(step.stepNo));
  return next === undefined ? null : next.stepNo;
}

export interface StepCardFunction {
  name: string;
  params: string[];
  /** The function body as the 80F inventory prints it (`readable`). */
  body: string;
}

export interface StepCardInput {
  name: string;
  label: string | null;
  source: string;
  /** True when the name is a formula column or a summary field of the template (an app value), false for test data. */
  fromApp: boolean;
  shown: string;
}

/**
 * A column aggregate the step uses: the values it takes, never its result
 * (V76: the user works the aggregate out; on a bare-aggregate formula the
 * result would be the step's own app value).
 */
export interface StepCardAggregate {
  functionName: string;
  column: string;
  /** The column's label in the inventory, else the column key. */
  label: string;
  shown: string[];
}

/** What the user calculates step `stepNo` from (exactly these ten keys). */
export interface StepCard {
  stepNo: number;
  setId: string;
  direction: string;
  row: string;
  label: string;
  readable: string;
  /** A number step (compared as a number, needs a calculator photo). */
  numeric: boolean;
  functions: StepCardFunction[];
  inputs: StepCardInput[];
  aggregates: StepCardAggregate[];
}

/**
 * The card of step `stepNo`. Refuses (throws one sentence) a step that is not in
 * the plan, and a step any earlier step of which has no hand value (V7).
 */
export function stepCard(
  template: RecorderTemplate,
  inventory: CalculationInventory,
  plan: SamplePlan,
  stepNo: number,
  entries: readonly HandEntry[],
): StepCard {
  const step = plan.steps.find((candidate) => candidate.stepNo === stepNo);
  if (step === undefined) throw new Error(`Step ${String(stepNo)} is not in the hand-calculation plan.`);
  const entered = new Set(entries.map((entry) => entry.stepNo));
  const missing = stepsInOrder(plan).find((earlier) => earlier.stepNo < stepNo && !entered.has(earlier.stepNo));
  if (missing !== undefined) {
    throw new Error(`Step ${stepNo} cannot be shown yet: step ${missing.stepNo} has no hand value (steps are entered in order, V7).`);
  }
  const [row] = planStepRows(template, { ...plan, steps: [step] });
  const appItemKeys = new Set(
    inventory.items.filter((item) => item.kind === 'column' || item.kind === 'summary').map((item) => item.key),
  );
  const functions = step.functionsCalled.map((name): StepCardFunction => {
    const item = inventory.items.find((candidate) => candidate.kind === 'function' && candidate.key === name);
    if (item === undefined) throw new Error(`Step ${stepNo} calls the function '${name}', which is not in the calculation inventory.`);
    return { name, params: [...item.params], body: item.readable };
  });
  const inputs = step.reads.map(
    (read): StepCardInput => ({
      name: read.name,
      label: read.label,
      source: read.source,
      fromApp: appItemKeys.has(read.name),
      shown: shownValue(read.value),
    }),
  );
  const aggregates = step.aggregates.map(
    (aggregate): StepCardAggregate => ({
      functionName: aggregate.functionName,
      column: aggregate.column,
      label: inventory.items.find((item) => item.key === aggregate.column)?.label ?? aggregate.column,
      shown: aggregate.values.map((value) => shownValue(value)),
    }),
  );
  return {
    stepNo: step.stepNo,
    setId: step.setId,
    direction: row.direction,
    row: row.row,
    label: step.label,
    readable: step.readable,
    numeric: isNumericStep(step),
    functions,
    inputs,
    aggregates,
  };
}

/** A step that has a hand value: its chain, the latest value, the app value as shown and the comparison. */
export interface StepResult {
  stepNo: number;
  /** The step's entries, by n (the first entry, then each correction). */
  chain: HandEntry[];
  /** The entry with the highest n: the step's hand value (V11). */
  latest: HandEntry;
  appShown: string;
  comparison: HandComparison;
}

/**
 * One result per plan step that has at least one entry, in stepNo order. A step
 * with no entry is not returned, so its app value never leaves this function
 * (V52). Refuses two entries with the same step and n (latestEntries).
 */
export function stepResults(plan: SamplePlan, entries: readonly HandEntry[]): StepResult[] {
  const latest = latestEntries(entries);
  const results: StepResult[] = [];
  for (const step of stepsInOrder(plan)) {
    const last = latest.get(step.stepNo);
    if (last === undefined) continue;
    const chain = entries.filter((entry) => entry.stepNo === step.stepNo).sort((a, b) => a.n - b.n);
    results.push({
      stepNo: step.stepNo,
      chain,
      latest: last,
      appShown: shownValue(step.appValue),
      comparison: compareHandValue(last.valueText, step.appValue),
    });
  }
  return results;
}

export interface ResultTotals {
  entered: number;
  total: number;
  /** The steps whose latest hand value does not agree. */
  disagree: number[];
}

export function resultTotals(results: readonly StepResult[], plan: SamplePlan): ResultTotals {
  return {
    entered: results.length,
    total: plan.steps.length,
    disagree: results.filter((result) => !result.comparison.agree).map((result) => result.stepNo),
  };
}
