/**
 * Phase 80G2 — the hand-calculation sample plan (samplePlan.ts).
 *
 * Task 1 (gate): every candidate re-checked here with the test's own context
 * (built from evaluateMockup's results, more loosely than the module does) and
 * against the 80G probed evaluation's hits; reads equal the app's values;
 * the candidates cover every item and every branch outcome.
 * Task 2: the plan covers everything, no step is redundant, the step counts
 * are within the planner's greedy numbers and are the minimum (exact search
 * here), plan order, sets used / dropped, determinism.
 */

import { describe, it, expect } from 'vitest';
import type { RecorderTemplate } from '../../types';
import { evaluate, parseExpression, type CellValue, type FormulaValue } from '../../modules/recorder/formula';
import { evaluateMockup, type MockupResult } from '../recorderTemplateMockup';
import { preRowSummaryIds } from '../recorderTemplateValidation';
import { buildStandardVariables } from '../referenceStandardVariables';
import { buildCalculationInventory } from '../templateVerification/calculationInventory';
import { generateMockupSets, type CoverageReport } from '../templateVerification/mockupGenerator';
import { evaluationArgs, type DirectionEvaluationArgs } from '../templateVerification/mockupInputSet';
import { allBranchKeys, buildCustomFunctions, probedEvaluate } from '../templateVerification/probedEvaluation';
import type { TemplateRanges } from '../templateVerification/mockupRanges';
import {
  buildSamplePlan,
  candidateSteps,
  coversOf,
  runSamplePlan,
  sampleUniverse,
  type CandidateStep,
  type SamplePlan,
  type SelectionStats,
} from '../templateVerification/samplePlan';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';
import { E2309_RANGES, E2658_RANGES, FORCE_RANGES } from './fixtures/templateVerificationRanges';

interface Case {
  name: string;
  template: RecorderTemplate;
  ranges: TemplateRanges;
  /** The planner's greedy (prompt, 2026-11-18): a larger count is a STOP. */
  maxSteps: number;
  /** Cells with a value over all sets and directions (planner, 80G correction VERIFY). */
  cells: number;
  /** Functions without ternaries: seen only through call-entered. */
  noTernaryFunctions: string[];
}

const CASES: Case[] = [
  { name: 'Force Rev.3', template: FORCE_REV3_TEMPLATE, ranges: FORCE_RANGES, maxSteps: 103, cells: 1008, noTernaryFunctions: ['poly', 'sig2'] },
  { name: 'E2309 Rev.2', template: CROSSHEAD_REV2_TEMPLATE, ranges: E2309_RANGES, maxSteps: 78, cells: 585, noTernaryFunctions: ['up2'] },
  { name: 'E2658', template: CROSSHEAD_SPEED_CERT_TEMPLATE, ranges: E2658_RANGES, maxSteps: 60, cells: 328, noTernaryFunctions: ['up2'] },
];

const TIMEOUT = 120_000;

interface Computed {
  report: CoverageReport;
  candidates: CandidateStep[];
  plan: SamplePlan;
  stats: SelectionStats;
}

const computed = new Map<string, Computed>();

function computedOf(c: Case): Computed {
  let value = computed.get(c.name);
  if (!value) {
    const report = generateMockupSets(c.template, c.ranges);
    const candidates = candidateSteps(c.template, report);
    const { plan, stats } = runSamplePlan(c.template, report);
    value = { report, candidates, plan, stats };
    computed.set(c.name, value);
  }
  return value;
}

/** Each set and direction: its evaluation args, evaluateMockup's result and the 80G hits per cell. */
interface DirectionRun {
  args: DirectionEvaluationArgs;
  mock: MockupResult;
  hits: Map<string, string[]>;
}

const runs = new Map<string, Map<string, DirectionRun>>();

function runsOf(c: Case): Map<string, DirectionRun> {
  let value = runs.get(c.name);
  if (!value) {
    value = new Map();
    for (const { set } of computedOf(c).report.sets) {
      for (const args of evaluationArgs(c.template, set)) {
        // The generator types data into every row, so set rows = evaluated rows.
        expect(args.rows.length).toBe(set.directions[args.directionId].rows.length);
        const mock = evaluateMockup(c.template, args.rows, args.env, args.standards, {}, args.textNames);
        const hits = new Map<string, Set<string>>();
        for (const hit of probedEvaluate(c.template, args).hits) {
          const key = `${hit.cellKey}|${hit.rowIndex ?? ''}`;
          if (!hits.has(key)) hits.set(key, new Set());
          hits.get(key)!.add(hit.key);
        }
        value.set(`${set.setId}|${args.directionId}`, {
          args,
          mock,
          hits: new Map([...hits].map(([key, keys]) => [key, [...keys].sort()])),
        });
      }
    }
    runs.set(c.name, value);
  }
  return value;
}

function runOf(c: Case, step: CandidateStep): DirectionRun {
  const run = runsOf(c).get(`${step.setId}|${step.directionId}`);
  if (!run) throw new Error(`no run for ${step.setId} ${step.directionId}`);
  return run;
}

function sameValue(a: FormulaValue, b: FormulaValue): boolean {
  return a === b || (typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b));
}

/**
 * The test's own context: a row cell sees its raw row with EVERY formula value
 * of that row that produced one (later columns too; a formula never reads
 * them) and the pre-row summary values; a summary sees all filled rows with
 * their values and EVERY summary value that produced one.
 */
function evaluateOwn(c: Case, step: CandidateStep): FormulaValue {
  const { args, mock } = runOf(c, step);
  const customFunctions = buildCustomFunctions(c.template);
  const fullRow = (i: number): Record<string, CellValue> => {
    const row: Record<string, CellValue> = { ...args.rows[i] };
    for (const [key, cell] of Object.entries(mock.rows[i])) if (!cell.error && !(key in row)) row[key] = cell.value as CellValue;
    return row;
  };
  const summaries = (ids: string[]): Record<string, CellValue> => {
    const map: Record<string, CellValue> = {};
    for (const id of ids) {
      const cell = mock.summary[id];
      if (cell) map[`SUMMARY_${id}`] = cell.error ? null : (cell.value as CellValue);
    }
    return map;
  };
  const preRow = preRowSummaryIds(c.template);
  if (step.rowIndex === null) {
    const id = step.itemKey.slice('SUMMARY_'.length);
    const field = c.template.summaryFields.find((f) => f.id === id)!;
    const isPreRow = preRow.includes(id);
    const rows = isPreRow ? args.rows : args.rows.map((_, i) => fullRow(i));
    const all = Object.keys(mock.summary).filter((key) => !mock.summary[key].error);
    return evaluate(parseExpression(field.expression), {
      kind: 'summary',
      rows,
      env: args.env,
      summary: summaries(isPreRow ? preRow.filter((key) => all.includes(key)) : all),
      customFunctions,
    });
  }
  const source = c.template.sections
    .flatMap((section) => section.columns.map((column) => ({ key: `${section.id}_${column.id}`, column })))
    .find(({ key }) => key === step.itemKey)!.column.expression!;
  const standardId = Object.values(args.rows[step.rowIndex]).find((value) => typeof value === 'string' && args.standards[value]);
  const std = typeof standardId === 'string' ? buildStandardVariables(args.standards[standardId]) : null;
  return evaluate(parseExpression(source), {
    kind: 'row',
    row: fullRow(step.rowIndex),
    env: args.env,
    std,
    summary: summaries(preRow),
    customFunctions,
  });
}

const ENV_SOURCES = new Set(['env', 'report', 'uuc', 'rec', 'dir', 'rstd']);

describe('Phase 80G2 Task 1 — candidate steps, each re-evaluated alone (GATE)', () => {
  it.each(CASES)(
    '1a $name: every candidate: value = evaluateMockup (own context here), outcomes = 80G hits',
    (c) => {
      const { candidates } = computedOf(c);
      expect(candidates.length).toBe(c.cells);
      const problems: string[] = [];
      for (const step of candidates) {
        const { mock, hits } = runOf(c, step);
        const where = `${step.setId} ${step.directionId} ${step.rowIndex} ${step.itemKey}`;
        const cell =
          step.rowIndex === null ? mock.summary[step.itemKey.slice('SUMMARY_'.length)] : mock.rows[step.rowIndex][step.itemKey];
        if (!cell || cell.error || !sameValue(cell.value as FormulaValue, step.appValue)) problems.push(`${where}: appValue`);
        if (!sameValue(evaluateOwn(c, step), step.appValue)) problems.push(`${where}: re-evaluated`);
        const expected = hits.get(`${step.itemKey}|${step.rowIndex ?? ''}`) ?? [];
        if (JSON.stringify(step.outcomes) !== JSON.stringify(expected)) problems.push(`${where}: outcomes`);
      }
      // Every cell with a value is a candidate, and no other.
      let withValue = 0;
      for (const { mock } of runsOf(c).values()) {
        for (const row of mock.rows) {
          for (const item of buildCalculationInventory(c.template).items) {
            if (item.kind === 'column' && row[item.key] && !row[item.key].error) withValue++;
          }
        }
        for (const cell of Object.values(mock.summary)) if (!cell.error) withValue++;
      }
      expect(withValue).toBe(candidates.length);
      expect(problems).toEqual([]);
    },
    TIMEOUT,
  );

  it.each(CASES)(
    '1b $name: every read and aggregate shows the app\'s value',
    (c) => {
      const problems: string[] = [];
      for (const step of computedOf(c).candidates) {
        const { args, mock } = runOf(c, step);
        const where = `${step.setId} ${step.directionId} ${step.rowIndex} ${step.itemKey}`;
        const names = step.reads.map((read) => read.name);
        if (new Set(names).size !== names.length) problems.push(`${where}: a name read twice`);
        for (const read of step.reads) {
          let expected: unknown;
          if (read.source === 'row-column') expected = step.rowIndex === null ? undefined : mock.rows[step.rowIndex][read.name]?.value;
          else if (read.source === 'summary') expected = mock.summary[read.name.slice('SUMMARY_'.length)]?.value;
          else if (ENV_SOURCES.has(read.source)) expected = args.env[read.name];
          else if (read.source === 'std') {
            const standardId = Object.values(args.rows[step.rowIndex!]).find((value) => typeof value === 'string' && args.standards[value]);
            expected = buildStandardVariables(args.standards[standardId as string])[read.name];
          } else expected = Symbol('unexpected source');
          if (!sameValue(read.value, expected as FormulaValue)) problems.push(`${where}: ${read.name} (${read.source})`);
        }
        for (const aggregate of step.aggregates) {
          const column = mock.rows.map((row) => row[aggregate.column]?.value);
          if (JSON.stringify(aggregate.values) !== JSON.stringify(column)) problems.push(`${where}: ${aggregate.functionName}(${aggregate.column})`);
        }
      }
      expect(problems).toEqual([]);
    },
    TIMEOUT,
  );

  it.each(CASES)(
    '1c $name: the candidates cover every inventory item and every branch outcome',
    (c) => {
      const covered = new Set(computedOf(c).candidates.flatMap(coversOf));
      const items = buildCalculationInventory(c.template).items.map((item) => item.key);
      const keys = allBranchKeys(c.template);
      expect(items.filter((key) => !covered.has(key))).toEqual([]);
      expect(keys.filter((key) => !covered.has(key))).toEqual([]);
      expect(sampleUniverse(c.template)).toEqual([...new Set([...items, ...keys])].sort());
    },
    TIMEOUT,
  );

  it.each(CASES)(
    '1d $name: a function without ternaries appears in functionsCalled',
    (c) => {
      const inventory = buildCalculationInventory(c.template);
      for (const name of c.noTernaryFunctions) {
        expect(inventory.items.find((item) => item.key === name)?.ternaries).toEqual([]);
        expect(computedOf(c).candidates.some((step) => step.functionsCalled.includes(name))).toBe(true);
      }
    },
    TIMEOUT,
  );
});

// ── Task 2 ───────────────────────────────────────────────────────────────────

/** The least number of candidates covering the universe: exact search (reductions + branch and bound). */
function minimumCover(universe: string[], covers: string[][]): number {
  let best = Number.POSITIVE_INFINITY;
  const solve = (open: Set<string>, sets: string[][], depth: number): void => {
    if (open.size === 0) {
      best = Math.min(best, depth);
      return;
    }
    let reduced = sets.map((set) => set.filter((key) => open.has(key))).filter((set) => set.length > 0);
    const seen = new Set<string>();
    reduced = reduced.filter((set) => {
      const signature = [...set].sort().join(',');
      if (seen.has(signature)) return false;
      seen.add(signature);
      return true;
    });
    const asSets = reduced.map((set) => new Set(set));
    reduced = reduced.filter((set, i) => !reduced.some((other, j) => j !== i && other.length > set.length && set.every((key) => asSets[j].has(key))));
    const largest = Math.max(...reduced.map((set) => set.length));
    if (depth + Math.ceil(open.size / largest) >= best) return;
    let key = '';
    let fewest = Number.POSITIVE_INFINITY;
    for (const candidate of open) {
      const n = reduced.filter((set) => set.includes(candidate)).length;
      if (n === 0) return;
      if (n < fewest) {
        fewest = n;
        key = candidate;
      }
    }
    for (const set of reduced.filter((s) => s.includes(key)).sort((a, b) => b.length - a.length)) {
      const next = new Set(open);
      for (const k of set) next.delete(k);
      solve(next, reduced, depth + 1);
    }
  };
  solve(new Set(universe), covers, 0);
  return best;
}

describe('Phase 80G2 Task 2 — selection and order', () => {
  it.each(CASES)(
    '2a $name: every universe key is covered; removing any single step leaves a key uncovered',
    (c) => {
      const { plan } = computedOf(c);
      const universe = sampleUniverse(c.template);
      const count = new Map<string, number>();
      for (const step of plan.steps) {
        expect(step.covers).toEqual(coversOf(step));
        for (const key of step.covers) count.set(key, (count.get(key) ?? 0) + 1);
      }
      expect(universe.filter((key) => !count.has(key))).toEqual([]);
      const redundant = plan.steps.filter((step) => step.covers.every((key) => count.get(key)! >= 2)).map((step) => step.stepNo);
      expect(redundant).toEqual([]);
    },
    TIMEOUT,
  );

  it.each(CASES)(
    '2b $name: steps <= the planner\'s greedy, and no smaller cover exists (exact search)',
    (c) => {
      const { plan, candidates } = computedOf(c);
      expect(plan.steps.length).toBeLessThanOrEqual(c.maxSteps);
      expect(plan.totals.steps).toBe(plan.steps.length);
      expect(minimumCover(sampleUniverse(c.template), candidates.map(coversOf))).toBe(plan.steps.length);
    },
    TIMEOUT,
  );

  it.each(CASES)(
    '2c $name: plan order (set, direction, pre-row summaries, rows, other summaries; 80F order); stepNo 1..n',
    (c) => {
      const { plan, report } = computedOf(c);
      const setIndex = new Map(report.sets.map(({ set }, i) => [set.setId, i]));
      const directionIndex = new Map((c.template.directions ?? []).map((direction, i) => [direction.id, i]));
      const inventory = new Map(buildCalculationInventory(c.template).items.map((item) => [item.key, item]));
      const position = (step: CandidateStep): number[] => {
        const item = inventory.get(step.itemKey)!;
        const group = item.stage === 'pre-row-summary' ? 0 : item.stage === 'column' ? 1 : 2;
        expect(item.stage === 'column').toBe(step.rowIndex !== null);
        return [setIndex.get(step.setId)!, directionIndex.get(step.directionId)!, group, step.rowIndex ?? -1, item.order];
      };
      const before = (a: number[], b: number[]): boolean => {
        for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i];
        return false;
      };
      plan.steps.forEach((step, i) => {
        expect(step.stepNo).toBe(i + 1);
        const item = inventory.get(step.itemKey)!;
        expect([step.label, step.readable]).toEqual([item.label, item.readable]);
        if (i > 0) expect(before(position(plan.steps[i - 1]), position(step))).toBe(true);
      });
    },
    TIMEOUT,
  );

  it.each(CASES)(
    '2d $name: sets = exactly the sets with a step (report order); droppedSetIds = the rest',
    (c) => {
      const { plan, report } = computedOf(c);
      const used = new Set(plan.steps.map((step) => step.setId));
      expect(plan.sets).toEqual(report.sets.filter(({ set }) => used.has(set.setId)).map(({ set }) => set));
      expect(plan.droppedSetIds).toEqual(report.sets.filter(({ set }) => !used.has(set.setId)).map(({ set }) => set.setId));
      expect([plan.templateId, plan.templateVersion, plan.seed]).toEqual([report.templateId, report.templateVersion, report.seed]);
      expect(plan.totals.items).toBe(buildCalculationInventory(c.template).items.length);
      expect(plan.totals.outcomes).toBe(allBranchKeys(c.template).length);
    },
    TIMEOUT,
  );

  it.each(CASES)(
    '2e $name: two runs give identical JSON (same report, and a report generated again)',
    (c) => {
      const { plan, report } = computedOf(c);
      const json = JSON.stringify(plan);
      expect(JSON.stringify(buildSamplePlan(c.template, report))).toBe(json);
      expect(JSON.stringify(buildSamplePlan(c.template, generateMockupSets(c.template, c.ranges)))).toBe(json);
    },
    TIMEOUT,
  );
});
